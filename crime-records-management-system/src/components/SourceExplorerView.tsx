import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { ProjectFileMeta, ProjectFilesResponse } from '../types';

export function SourceExplorerView() {
  const [files, setFiles] = useState<ProjectFileMeta[]>([]);
  const [stack, setStack] = useState<string[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('pom.xml');
  const [content, setContent] = useState<string>('');
  const [filter, setFilter] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/project/files')
      .then((res) => res.json() as Promise<ProjectFilesResponse>)
      .then((data) => {
        setFiles(data.files);
        setStack(data.stack);
        if (data.files.length > 0) {
          const initial =
            data.files.find((f) => f.path.endsWith('SecurityConfig.java'))?.path ||
            data.files[0].path;
          setSelectedPath(initial);
        }
      })
      .catch(() => setError('Unable to load Spring Boot project files from server.'))
      .finally(() => setLoadingList(false));
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    setLoadingFile(true);
    fetch(`/api/project/file?path=${encodeURIComponent(selectedPath)}`)
      .then((res) => res.json())
      .then((data: { content?: string; error?: string }) => {
        if (data.error) {
          setError(data.error);
          setContent('');
        } else {
          setError('');
          setContent(data.content ?? '');
        }
      })
      .catch(() => setError('Failed to read selected file.'))
      .finally(() => setLoadingFile(false));
  }, [selectedPath]);

  const filteredFiles = files.filter((f) =>
    f.path.toLowerCase().includes(filter.trim().toLowerCase())
  );

  function handleCopy() {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Spring Boot Project Source
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {stack.join(' · ') || 'Java 21 · Spring Boot 3.3.5 · MySQL 8 · Hibernate ORM · Spring Security 6 · Thymeleaf'}
          </p>
        </div>
        <a
          href="/api/project/download"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          Download Maven ZIP
        </a>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        Java, Maven, and MySQL are not installed in this browser sandbox, so the interactive portal runs locally while the complete runnable Spring Boot 3 + MySQL + Hibernate + Spring Security + Thymeleaf codebase is ready here to inspect or download.
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-slate-200 bg-white lg:grid-cols-12">
        <aside className="flex max-h-[640px] flex-col border-b border-slate-200 lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="border-b border-slate-200 p-3">
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Filter ${files.length} files...`}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingList ? (
              <div className="p-4 text-xs text-slate-500">Loading file tree...</div>
            ) : (
              filteredFiles.map((file) => {
                const active = file.path === selectedPath;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`flex w-full items-start gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active ? 'bg-blue-50 text-blue-900 font-medium' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <FileCode2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="break-all font-mono">{file.path}</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex max-h-[640px] flex-col lg:col-span-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <span className="truncate font-mono text-xs font-medium text-slate-800">{selectedPath}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="flex-1 overflow-auto bg-slate-950 p-4">
            {loadingFile ? (
              <div className="font-mono text-xs text-slate-400">Loading file contents...</div>
            ) : (
              <pre className="font-mono text-xs leading-6 text-slate-100 whitespace-pre">{content}</pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
