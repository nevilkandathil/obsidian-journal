import ImportClient from './import-client'

export default function ImportPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Import Trades</h2>
        <p className="text-sm text-muted-foreground">
          Upload your Questrade activity CSV to import trades.
        </p>
      </div>
      <ImportClient />
    </div>
  )
}
