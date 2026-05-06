"use client"
import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Upload, FileText, Trash2, Star, StarOff, Loader2, Brain } from "lucide-react"
import { resumeApi } from "@/lib/api"
import type { Resume } from "@/types"
import { formatFileSize, formatDate, cn } from "@/lib/utils"
import { useResumeStore } from "@/store"
import toast from "react-hot-toast"

export default function ResumePage() {
  const qc = useQueryClient()
  const { isUploading, uploadProgress, setUploading, setUploadProgress } = useResumeStore()
  const [selected, setSelected] = useState<Resume | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ["resumes"],
    queryFn: () => resumeApi.list().then(r => r.data.data as Resume[]),
  })

  const resumes = data || []

  const uploadMutation = useMutation({
    mutationFn: (fd: FormData) => resumeApi.upload(fd, p => setUploadProgress(p)),
    onMutate: () => setUploading(true),
    onSuccess: res => { toast.success("Uploaded!"); qc.invalidateQueries({ queryKey: ["resumes"] }); setSelected(res.data.data) },
    onError: () => toast.error("Upload failed"),
    onSettled: () => { setUploading(false); setUploadProgress(0) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => resumeApi.delete(id),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["resumes"] }); setSelected(null) },
  })

  const analyzeMutation = useMutation({
    mutationFn: (id: string) => resumeApi.analyze(id),
    onSuccess: res => { toast.success("Analysis done!"); setSelected(res.data.data); qc.invalidateQueries({ queryKey: ["resumes"] }) },
    onError: () => toast.error("Analysis failed"),
  })

  const onDrop = useCallback((files: File[]) => {
    if (!files[0]) return
    const fd = new FormData()
    fd.append("file", files[0])
    fd.append("name", files[0].name.replace(/\.[^.]+$/, ""))
    uploadMutation.mutate(fd)
  }, [uploadMutation])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { "application/pdf": [".pdf"], "application/msword": [".doc"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"] }, maxSize: 5 * 1024 * 1024, maxFiles: 1, disabled: isUploading })

  return (
    <div className="max-w-5xl">
      <div className="mb-6"><h1 className="text-2xl font-bold">Resume Manager</h1><p className="text-muted-foreground text-sm mt-1">Upload and manage your resumes.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div {...getRootProps()} className={cn("border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all", isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50", isUploading && "opacity-70 cursor-not-allowed")}>
            <input {...getInputProps()} />
            {isUploading ? (
              <div className="space-y-3">
                <Loader2 className="w-10 h-10 mx-auto text-primary animate-spin" />
                <p className="text-sm font-medium">Uploading...</p>
                <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full transition-all" style={{ width: `${uploadProgress}%` }} /></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto"><Upload className="w-6 h-6 text-primary" /></div>
                <div><p className="font-medium text-sm">Drop your resume here</p><p className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX up to 5MB</p></div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            {isLoading ? [1,2].map(i => <div key={i} className="shimmer h-20 rounded-2xl" />) :
              resumes.length === 0 ? <div className="text-center py-8 text-muted-foreground text-sm">No resumes yet. Upload above.</div> :
              resumes.map(r => (
                <div key={r.id} onClick={() => setSelected(r)} className={cn("p-4 rounded-2xl border cursor-pointer transition-all", selected?.id === r.id ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/30")}>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center shrink-0"><FileText className="w-4 h-4 text-red-500" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{r.name}</p>
                      <p className="text-xs text-muted-foreground">{formatFileSize(r.file_size)} · {formatDate(r.created_at)}</p>
                      {r.ats_score && <p className="text-xs text-emerald-600 font-medium mt-1">ATS: {r.ats_score}%</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 pt-2 border-t border-border">
                    {r.is_default && <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium mr-auto">Default</span>}
                    {!r.is_default && <span className="flex-1" />}
                    <button onClick={e => { e.stopPropagation(); analyzeMutation.mutate(r.id) }} className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-500 hover:bg-indigo-50 transition-all" title="AI Analyze"><Brain className="w-3.5 h-3.5" /></button>
                    <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(r.id) }} className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-all" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))
            }
          </div>
        </div>
        <div className="lg:col-span-2">
          {selected ? (
            <div className="bg-card rounded-2xl border border-border p-6">
              <h2 className="font-bold text-lg mb-4">{selected.name}</h2>
              {selected.ats_score && <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20"><p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">ATS Score: {selected.ats_score}%</p></div>}
              {selected.skills?.length > 0 && <div className="mb-4"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Skills</p><div className="flex flex-wrap gap-1.5">{selected.skills.map(s => <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">{s}</span>)}</div></div>}
              {selected.summary && <div><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Summary</p><p className="text-sm text-muted-foreground">{selected.summary}</p></div>}
              {!selected.ats_score && <div className="text-center py-8 text-muted-foreground"><Brain className="w-8 h-8 mx-auto mb-2 opacity-40" /><p className="text-sm">Click the brain icon to run AI analysis</p></div>}
            </div>
          ) : (
            <div className="h-full min-h-64 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border text-center p-8">
              <FileText className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="font-medium text-muted-foreground">Select a resume to preview</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
