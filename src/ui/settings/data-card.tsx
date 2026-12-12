import { useRef, useState } from 'preact/hooks'
import { exportBackup, importBackup, resetEverything } from '../../state/store'
import { BACKUP_FILE_NAME } from '../../storage/backup'

function downloadBackup(): void {
  const url = URL.createObjectURL(new Blob([exportBackup()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = BACKUP_FILE_NAME
  link.click()
  URL.revokeObjectURL(url)
}

export function DataCard() {
  const [status, setStatus] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const importFile = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setStatus(importBackup(await file.text()) ? 'Import réussi.' : 'Fichier invalide.')
  }
  const reset = () => {
    if (!confirm('Effacer repas et réglages ?')) return
    resetEverything()
    setStatus('Données effacées.')
  }
  return (
    <section class="card">
      <h2>Données</h2>
      <div class="toolbar">
        <button type="button" class="button" onClick={downloadBackup}>
          Exporter (JSON)
        </button>
        <button type="button" class="button button-ghost" onClick={() => fileInput.current?.click()}>
          Importer
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => importFile(event.currentTarget)}
        />
        <button type="button" class="button button-ghost" onClick={reset}>
          Tout effacer
        </button>
      </div>
      <p class="hint" role="status">
        {status}
      </p>
    </section>
  )
}
