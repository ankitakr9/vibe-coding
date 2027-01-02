import { useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { ALL_SPRING_BOOT_FILES } from '../data/springBootFiles';
import type { SourceFileEntry } from '../types';

const CATEGORIES: SourceFileEntry['category'][] = [
  'Build & Config',
  'SQL Schema',
  'Entities',
  'Repositories',
  'Security',
  'Services',
  'Controllers',
  'Thymeleaf UI',
];

export function SourceExplorerView() {
  const [selectedPath, setSelectedPath] = useState(ALL_SPRING_BOOT_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedFile =
    ALL_SPRING_BOOT_FILES.find((f) => f.path === selectedPath) ?? ALL_SPRING_BOOT_FILES[0];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context.
    }
  }

  async function handleDownloadZip() {
    setDownloading(true);
    try {
      const zip = new JSZip();
      for (const file of ALL_SPRING_BOOT_FILES) {
        zip.file(`tracevault-spring-boot/${file.path}`, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'tracevault-spring-boot-project.zip';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <h2 className="text-base font-semibold text-slate-900">
            Spring Boot, MySQL, Thymeleaf, Spring Security &amp; Hibernate ORM Source
          </h2>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            This live web preview runs on Node.js because Java and MySQL are unavailable in the hosted browser sandbox. Browse or download the complete Maven project below to run the exact requested stack locally with JDK 17 and MySQL 8.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'Packaging...' : 'Download Maven ZIP'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-lg overflow-hidden min-h-[600px]">
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/60 overflow-y-auto max-h-[700px] p-3 space-y-4">
          {CATEGORIES.map((category) => {
            const files = ALL_SPRING_BOOT_FILES.filter((f) => f.category === category);
            if (files.length === 0) return null;
            return (
              <div key={category}>
                <p className="px-2 pb-1.5 text-xs font-semibold text-slate-500">{category}</p>
                <div className="space-y-0.5">
                  {files.map((file) => {
                    const name = file.path.split('/').pop() ?? file.path;
                    const active = file.path === selectedFile.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`w-full px-2.5 py-2 text-left rounded-md text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-700 text-white font-medium'
                            : 'text-slate-700 hover:bg-slate-200/70'
                        }`}
                      >
                        <FileCode2 className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-100' : 'text-slate-400'}`} />
                        <span className="truncate font-mono">{name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-slate-900 truncate">{selectedFile.path}</p>
              <p className="text-xs text-slate-500 mt-0.5">{selectedFile.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy File'}</span>
            </button>
          </div>
          <div className="flex-1 bg-slate-950 text-slate-100 overflow-auto max-h-[640px]">
            <pre className="p-5 text-xs font-mono leading-relaxed whitespace-pre">
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
