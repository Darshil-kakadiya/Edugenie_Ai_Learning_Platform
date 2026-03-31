import { Node, mergeAttributes, ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { Mermaid } from './VisualRenderer';
import React from 'react';

export const MermaidExtension = Node.create({
    name: 'mermaid',
    priority: 1000,
    group: 'block',
    content: 'text*',
    marks: '',
    code: true,
    defining: true,

    addAttributes() {
        return {
            chart: {
                default: 'graph TD\n  A --> B',
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: 'mermaid-node',
                preserveWhitespace: 'full',
            },
        ];
    },

    renderHTML({ HTMLAttributes }) {
        return ['mermaid-node', mergeAttributes(HTMLAttributes), 0];
    },

    addNodeView() {
        return ReactNodeViewRenderer((props) => {
            const { node } = props;
            return (
                <NodeViewWrapper className="my-6 relative group mermaid-node-rendered">
                    <Mermaid chart={node.textContent || ''} />
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        {/* Add controls here if needed */}
                    </div>
                </NodeViewWrapper>
            );
        });
    },
});
