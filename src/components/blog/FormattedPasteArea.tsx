import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

// Define our component props interface
interface FormattedPasteAreaProps {
  content: string;
  onChange: (content: string) => void;
}

const FormattedPasteArea = ({ content, onChange }: FormattedPasteAreaProps) => {
  const [localContent, setLocalContent] = useState(content);
  const isInternalChange = useRef(false);
  const prevContentRef = useRef(content);

  // Update local content only when external content changes
  useEffect(() => {
    if (content !== prevContentRef.current && !isInternalChange.current) {
      setLocalContent(content);
      prevContentRef.current = content;
    }
    isInternalChange.current = false;
  }, [content]);

  const handleEditorChange = useCallback(
    (newContent: string) => {
      isInternalChange.current = true;
      setLocalContent(newContent);
      prevContentRef.current = newContent;
      
      if (typeof onChange === 'function') {
        onChange(newContent);
      }
    },
    [onChange]
  );

  // Memoize the modules configuration
  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'align': [] }],
      ['blockquote', 'code-block'],
      ['link'],
      ['clean']
    ],
    clipboard: {
      matchVisual: false
    },
    keyboard: {
      bindings: {
        tab: {
          key: 9,
          handler: () => true
        }
      }
    }
  }), []);

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'list', 'bullet',
    'align',
    'blockquote', 'code-block',
    'link'
  ];

  return (
    <div className="formatted-paste-area">
      <style>
        {`
          .formatted-paste-area .quill {
            border-radius: 0.375rem;
          }
          .formatted-paste-area .ql-editor {
            min-height: 200px;
            font-family: system-ui, -apple-system, sans-serif;
            font-size: 16px;
            line-height: 1.5;
            background: white;
          }
          .formatted-paste-area .ql-toolbar {
            border-top-left-radius: 0.375rem;
            border-top-right-radius: 0.375rem;
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            position: sticky;
            top: 0;
            z-index: 10;
          }
          .formatted-paste-area .ql-container {
            border: 1px solid #e5e7eb;
            border-top: none;
            border-bottom-left-radius: 0.375rem;
            border-bottom-right-radius: 0.375rem;
            font-size: 16px;
            height: auto;
            min-height: 200px;
          }
          .formatted-paste-area .ql-snow .ql-tooltip {
            background-color: #fff;
            box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
            border-radius: 0.375rem;
          }
          .formatted-paste-area .ql-snow .ql-picker {
            color: #374151;
          }
          .formatted-paste-area .ql-snow .ql-stroke {
            stroke: #374151;
          }
          .formatted-paste-area .ql-snow .ql-fill {
            fill: #374151;
          }
          .formatted-paste-area .ql-snow.ql-toolbar button:hover,
          .formatted-paste-area .ql-snow .ql-toolbar button:hover {
            color: #2563eb;
          }
          .formatted-paste-area .ql-snow.ql-toolbar button:hover .ql-stroke,
          .formatted-paste-area .ql-snow .ql-toolbar button:hover .ql-stroke {
            stroke: #2563eb;
          }
          .formatted-paste-area .ql-snow.ql-toolbar button:hover .ql-fill,
          .formatted-paste-area .ql-snow .ql-toolbar button:hover .ql-fill {
            fill: #2563eb;
          }
        `}
      </style>
      <ReactQuill
        theme="snow"
        value={localContent}
        onChange={handleEditorChange}
        modules={modules}
        formats={formats}
        preserveWhitespace
      />
    </div>
  );
};

export default FormattedPasteArea;
