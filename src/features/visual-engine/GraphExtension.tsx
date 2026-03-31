import { Node, mergeAttributes, ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { GraphRenderer, extractJSON } from './VisualRenderer';
import React from 'react';

export const GraphExtension = Node.create({
    name: 'graph',
    priority: 1000,
    group: 'block',
    content: 'text*',
    marks: '',
    code: true,
    defining: true,

    addAttributes() {
        return {
            data: {
                default: [],
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: 'graph-node',
                preserveWhitespace: 'full',
            },
        ];
    },

    renderHTML({ HTMLAttributes }) {
        return ['graph-node', mergeAttributes(HTMLAttributes), 0];
    },

    addNodeView() {
        return ReactNodeViewRenderer((props) => {
            const { node } = props;
            let data: any = [];
            try {
                const cleanJson = extractJSON(node.textContent || '[]');
                data = JSON.parse(cleanJson);
            } catch (e) {
                console.error("Failed to parse graph data", e);
            }
            return (
                <NodeViewWrapper className="my-6 graph-node-rendered">
                    <GraphRenderer data={data} />
                </NodeViewWrapper>
            );
        });
    },
});
