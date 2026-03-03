'use client'

import { useRef, useState, useTransition } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { parseQuestradeCSV, ParsedTrade } from '@/lib/csv/questrade-parser'
import { importCSV } from '@/app/actions/import-csv'
import { toast } from 'sonner'

function formatPnl(pnl: number) {
  const sign = pnl >= 0 ? '+' : ''
  return `${sign}$${pnl.toFixed(2)}`
}

function PnlCell({ value }: { value: number }) {
  return (
    <span className={value >= 0 ? 'text-[#00C896]' : 'text-[#C84B4B]'}>
      {formatPnl(value)}
    </span>
  )
}

export default function ImportClient() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState<ParsedTrade[] | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileObj, setFileObj] = useState<File | null>(null)
  const [parseErrors, setParseErrors] = useState<string[]>([])
  const [isPending, startTransition] = useTransition()

  function handleFile(file: File) {
    setFileName(file.name)
    setFileObj(file)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      const { trades, errors } = parseQuestradeCSV(text)
      setPreview(trades)
      setParseErrors(errors)
    }
    reader.readAsText(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file?.name.endsWith('.csv')) handleFile(file)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  function handleConfirm() {
    if (!fileObj || !preview) return

    startTransition(async () => {
      const formData = new FormData()
      formData.append('file', fileObj)
      const result = await importCSV(formData)

      if (result.success) {
        toast.success(
          `Imported ${result.tradesCreated} new trades, updated ${result.tradesUpdated}.`
        )
        setPreview(null)
        setFileName('')
        setFileObj(null)
      } else {
        toast.error(result.error ?? 'Import failed')
      }
    })
  }

  const closed = preview?.filter((t) => t.status === 'closed').length ?? 0
  const expired = preview?.filter((t) => t.status === 'expired').length ?? 0
  const open = preview?.filter((t) => t.status === 'open').length ?? 0

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <Card
        className={`glass-card border-dashed cursor-pointer transition-colors ${
          dragging ? 'border-[#00C896]/50 bg-[#00C896]/5' : 'border-white/10'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <CardContent className="flex flex-col items-center justify-center py-12 gap-3">
          {fileName ? (
            <>
              <FileText className="w-8 h-8 text-[#00C896]" />
              <p className="text-sm font-medium text-foreground">{fileName}</p>
              <p className="text-xs text-muted-foreground">Click to change file</p>
            </>
          ) : (
            <>
              <Upload className="w-8 h-8 text-muted-foreground" />
              <p className="text-sm text-foreground">Drop your Questrade CSV here</p>
              <p className="text-xs text-muted-foreground">or click to browse</p>
            </>
          )}
        </CardContent>
      </Card>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleInputChange}
      />

      {/* Parse errors */}
      {parseErrors.length > 0 && (
        <div className="p-3 rounded-lg bg-yellow-950/30 border border-yellow-900/30 text-xs text-yellow-400 space-y-1">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={14} />
            {parseErrors.length} parse warning(s)
          </div>
          {parseErrors.slice(0, 3).map((e, i) => <p key={i}>{e}</p>)}
        </div>
      )}

      {/* Preview */}
      {preview && (
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                Preview — {preview.length} trades found
              </CardTitle>
              <div className="flex gap-2">
                <Badge variant="outline" className="text-[#00C896] border-[#00C896]/30">
                  {open} open
                </Badge>
                <Badge variant="outline" className="text-foreground border-white/20">
                  {closed} closed
                </Badge>
                {expired > 0 && (
                  <Badge variant="outline" className="text-[#C84B4B] border-[#C84B4B]/30">
                    {expired} expired
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-80 overflow-y-auto rounded-lg border border-white/10">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background border-b border-white/10">
                  <tr className="text-muted-foreground text-xs">
                    <th className="text-left py-2 px-3">Opened</th>
                    <th className="text-left py-2 px-3">Underlying</th>
                    <th className="text-left py-2 px-3">Type</th>
                    <th className="text-right py-2 px-3">Strike</th>
                    <th className="text-left py-2 px-3">Expiry</th>
                    <th className="text-left py-2 px-3">Status</th>
                    <th className="text-right py-2 px-3">Qty</th>
                    <th className="text-right py-2 px-3">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((trade, i) => (
                    <tr
                      key={i}
                      className={`border-b border-white/5 ${
                        trade.status !== 'open' && trade.totalPnl >= 0
                          ? 'bg-win'
                          : trade.status !== 'open' && trade.totalPnl < 0
                          ? 'bg-loss'
                          : ''
                      }`}
                    >
                      <td className="py-2 px-3 text-muted-foreground">{trade.openedAt}</td>
                      <td className="py-2 px-3 font-medium">{trade.underlying}</td>
                      <td className="py-2 px-3 uppercase text-xs">{trade.optionType}</td>
                      <td className="py-2 px-3 text-right">${trade.strike}</td>
                      <td className="py-2 px-3 text-muted-foreground">{trade.expiry}</td>
                      <td className="py-2 px-3">
                        <Badge
                          variant="outline"
                          className={
                            trade.status === 'open'
                              ? 'text-[#00C896] border-[#00C896]/30 text-xs'
                              : trade.status === 'expired'
                              ? 'text-[#C84B4B] border-[#C84B4B]/30 text-xs'
                              : 'text-muted-foreground border-white/20 text-xs'
                          }
                        >
                          {trade.status}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-right">{trade.totalQty}</td>
                      <td className="py-2 px-3 text-right">
                        {trade.status !== 'open' ? (
                          <PnlCell value={trade.totalPnl} />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                onClick={handleConfirm}
                disabled={isPending}
                className="bg-[#00C896] text-black hover:bg-[#00C896]/90 font-medium"
              >
                {isPending ? (
                  'Importing…'
                ) : (
                  <>
                    <CheckCircle size={15} className="mr-2" />
                    Confirm Import
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
