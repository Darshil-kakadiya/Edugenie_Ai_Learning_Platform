import { GoogleGenerativeAI } from "@google/generative-ai";
import { supabase } from "./supabaseClient";
import { scrubPII } from "./pii-scrubber";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_SEARCH_API_KEY || "");

/**
 * Service to handle document chunking, embedding generation, and persistent storage.
 */
export class EmbeddingService {
  private static readonly FALLBACK_MODELS = ["text-embedding-005", "gemini-embedding-001", "text-embedding-004", "embedding-001"];
  private static modelIdx = 0;
  private static activeModel = genAI.getGenerativeModel({ model: EmbeddingService.FALLBACK_MODELS[0] });

  /**
   * Splits text into overlapping chunks for better context preservation.
   */
  private static chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
    const chunks: string[] = [];
    let curIdx = 0;

    while (curIdx < text.length) {
      let endIdx = curIdx + chunkSize;
      chunks.push(text.slice(curIdx, endIdx));
      curIdx = endIdx - overlap;
    }

    return chunks;
  }

  /**
   * Generates a vector embedding for a single text chunk.
   */
  public static async generateEmbedding(text: string): Promise<number[]> {
    try {
      const result = await this.activeModel.embedContent(text);
      return result.embedding.values;
    } catch (error: any) {
      const errorMessage = error.message || "";
      const statusCode = error.status || (errorMessage.includes('404') ? 404 : 0);
      const currentModelName = this.FALLBACK_MODELS[this.modelIdx];
      
      // 1. Check for Service Disabled/Not Used Error
      if (errorMessage.includes('SERVICE_DISABLED') || errorMessage.includes('Generative Language API has not been used')) {
        const projectMatch = errorMessage.match(/project (\d+)/);
        const projectId = projectMatch ? projectMatch[1] : '225253195752';
        
        console.error("\n" + "=".repeat(80));
        console.error("🚨 GOOGLE GENERATIVE LANGUAGE API IS DISABLED");
        console.error(`Please enable the API for your project at the following URL:`);
        console.error(`🔗 https://console.developers.google.com/apis/api/generativelanguage.googleapis.com/overview?project=${projectId}`);
        console.error("=".repeat(80) + "\n");
      } 
      // 2. Check for API Key Restrictions (Blocked Service)
      else if (errorMessage.includes('API_KEY_SERVICE_BLOCKED') || errorMessage.includes('Requests to this API... are blocked')) {
        console.error("\n" + "=".repeat(80));
        console.error("🚫 GOOGLE API KEY RESTRICTION DETECTED");
        console.error("Your API Key has restrictions that block the 'Generative Language API'.");
        console.error("To fix this:");
        console.error("1. Go to: https://console.cloud.google.com/apis/credentials");
        console.error("2. Edit your API Key and either remove restrictions or allow 'Generative Language API'.");
        console.error("=".repeat(80) + "\n");
      }
      // 3. Handle Model Not Found (404) - Better Fallback Sequence
      else if (statusCode === 404 && this.modelIdx < this.FALLBACK_MODELS.length - 1) {
        console.warn(`[EmbeddingService] Model '${currentModelName}' not found. Falling back to the next available one...`);
        this.modelIdx++;
        const nextModelName = this.FALLBACK_MODELS[this.modelIdx];
        this.activeModel = genAI.getGenerativeModel({ model: nextModelName });
        console.info(`[EmbeddingService] Now trying model: ${nextModelName}`);
        return this.generateEmbedding(text); // Retry recursively with next model
      }
      
      console.error(`Embedding Generation Error [Model: ${currentModelName}]:`, errorMessage);
      throw error;
    }
  }

  /**
   * Processes a PDF: Scrubs PII, Chunks, Embeds, and Stores.
   */
  public static async processAndStorePDF(pdfId: string, rawText: string) {
    console.log(`[EmbeddingService] Starting processing for PDF: ${pdfId}`);
    
    // 1. Scrub PII
    const cleanText = scrubPII(rawText);
    
    // 2. Chunk Text
    const chunks = this.chunkText(cleanText);
    console.log(`[EmbeddingService] Generated ${chunks.length} chunks`);

    // 3. Generate Embeddings & Store in Batches
    const batchSize = 10;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      
      const insertData = await Promise.race([
        Promise.all(batch.map(async (content, idx) => {
          const embedding = await this.generateEmbedding(content);
          return {
            pdf_id: pdfId,
            chunk_content: content,
            embedding: embedding,
            page_number: Math.floor((i + idx) / 2) + 1, // Rough estimate
            metadata: { batch: Math.floor(i / batchSize) }
          };
        })),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Embedding Timeout")), 30000))
      ]) as any[];

      const { error } = await supabase.from('pdf_chunks').insert(insertData);
      
      if (error) {
        console.error("[EmbeddingService] Batch Insert Error:", error);
        throw error;
      }
      
      console.log(`[EmbeddingService] Processed batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunks.length / batchSize)}`);
    }

    // 4. Mark PDF as processed
    await supabase.from('pdfs').update({ is_processed: true }).eq('id', pdfId);
    console.log(`[EmbeddingService] PDF ${pdfId} fully processed and vectorized.`);
  }

  /**
   * Semantic Retrieval: find most relevant chunks for a query.
   */
  public static async getRelevantContext(pdfId: string, query: string, matchCount: number = 6): Promise<string> {
    try {
      const queryEmbedding = await this.generateEmbedding(query);

      const { data: chunks, error } = await supabase.rpc('match_pdf_chunks', {
        query_embedding: queryEmbedding,
        match_threshold: 0.5,
        match_count: matchCount,
        filter_pdf_id: pdfId
      });

      if (error) throw error;
      if (!chunks || chunks.length === 0) return '';

      // Sort by page number to maintain some logical order
      const sortedChunks = [...chunks].sort((a, b) => (a.page_number || 0) - (b.page_number || 0));
      
      return sortedChunks.map(c => `[Context - Page ${c.page_number}]: ${c.chunk_content}`).join('\n\n---\n\n');
    } catch (error: any) {
      if (!error.message?.includes('SERVICE_DISABLED')) {
        console.error("Semantic Retrieval Error:", error);
      }
      return ''; // Fallback to empty context
    }
  }
}
