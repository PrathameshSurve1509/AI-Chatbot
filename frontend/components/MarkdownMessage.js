"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

// Code block component
function CodeBlock({ language, code }) {
  const [copyStatus, setCopyStatus] = useState("Copy code");

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);

      setCopyStatus("Copied!");

      setTimeout(() => {
        setCopyStatus("Copy code");
      }, 2000);

    } catch (error) {
      console.error("Copy failed:", error);
      setCopyStatus("Copy failed");

      setTimeout(() => {
        setCopyStatus("Copy code");
      }, 2000);
    }
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-gray-700">

      {/* Code block header */}
      <div className="flex items-center justify-between bg-gray-900 px-4 py-2">

        <span className="text-xs text-gray-400">
          {language || "text"}
        </span>

        <button
          type="button"
          onClick={copyCode}
          className={`text-xs px-3 py-1 rounded-md hover:bg-gray-700 transition ${
            copyStatus === "Copied!"
              ? "text-green-400"
              : "text-gray-300"
          }`}
          aria-live="polite"
        >
          {copyStatus}
        </button>

      </div>

      {/* Syntax highlighting */}
      <SyntaxHighlighter
        language={language || "text"}
        style={vscDarkPlus}
        showLineNumbers={false}
        wrapLongLines={false}
        customStyle={{
          margin: 0,
          padding: "16px",
          background: "#030712",
          fontSize: "14px",
          borderRadius: 0,
          overflowX: "auto",
        }}
      >
        {code}
      </SyntaxHighlighter>

    </div>
  );
}

// Markdown message component
export default function MarkdownMessage({ content }) {
  return (
    <div className="space-y-3 break-words leading-relaxed">

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{

          h1: ({ children }) => (
            <h1 className="text-2xl font-bold mt-4 mb-2">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="text-xl font-bold mt-4 mb-2">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="text-lg font-semibold mt-3 mb-2">
              {children}
            </h3>
          ),

          p: ({ children }) => (
            <p className="mb-3">{children}</p>
          ),

          ul: ({ children }) => (
            <ul className="list-disc pl-6 space-y-1">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="list-decimal pl-6 space-y-1">
              {children}
            </ol>
          ),

          strong: ({ children }) => (
            <strong className="font-bold text-white">
              {children}
            </strong>
          ),

          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-500 pl-4 italic text-gray-300">
              {children}
            </blockquote>
          ),

          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 underline"
            >
              {children}
            </a>
          ),

          // Render fenced code blocks
          pre: ({ children }) => {
            const codeElement = children;

            const className =
              codeElement?.props?.className || "";

            const match =
              /language-([^\s]+)/.exec(className);

            const language = match
              ? match[1]
              : "text";

            const code = String(
              codeElement?.props?.children ?? ""
            ).replace(/\n$/, "");

            return (
              <CodeBlock
                language={language}
                code={code}
              />
            );
          },

          // Render inline code
          code: ({ children, className }) => (
            <code
              className={`font-mono text-sm ${
                className ||
                "bg-gray-900 text-blue-300 rounded px-1.5 py-0.5"
              }`}
            >
              {children}
            </code>
          ),

          table: ({ children }) => (
            <div className="overflow-x-auto my-4">
              <table className="w-full border-collapse border border-gray-600">
                {children}
              </table>
            </div>
          ),

          th: ({ children }) => (
            <th className="border border-gray-600 bg-gray-700 px-4 py-2 text-left">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="border border-gray-600 px-4 py-2">
              {children}
            </td>
          ),

          hr: () => (
            <hr className="border-gray-600 my-4" />
          ),
        }}
      >
        {content || ""}
      </ReactMarkdown>

    </div>
  );
}