import React from 'react';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import PeptideStructureViewer from '@/components/product/PeptideStructureViewer';
import ClinicalBiomarkerRangeChart from '@/components/diagnostic/ClinicalBiomarkerRangeChart';

const defaultComponents = {
  PeptideStructure: (props) => <PeptideStructureViewer product={props} />,
  BiomarkerChart: (props) => <ClinicalBiomarkerRangeChart {...props} />,
  blockquote: (props) => (
    <blockquote
      style={{
        margin: '1rem 0',
        padding: '0.85rem 1.1rem',
        borderLeft: '3px solid #1a73e8',
        backgroundColor: '#f8fafc',
        borderRadius: '4px',
        color: '#334155',
      }}
      {...props}
    />
  ),
  table: (props) => (
    <div style={{ overflowX: 'auto', margin: '1rem 0' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '0.875rem',
          border: '1px solid #dadce0',
        }}
        {...props}
      />
    </div>
  ),
};

/**
 * AtlasMdxRenderer — Server-rendered MDX clinical journal renderer supporting
 * GitHub-flavored tables, auto heading anchors, and embedded clinical components.
 */
export default function AtlasMdxRenderer({ source = '', components = {} }) {
  if (!source) return null;
  return (
    <MDXRemote
      source={source}
      components={{ ...defaultComponents, ...components }}
      options={{
        mdxOptions: {
          remarkPlugins: [remarkGfm],
          rehypePlugins: [rehypeSlug],
        },
      }}
    />
  );
}
