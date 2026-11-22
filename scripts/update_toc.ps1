$word = New-Object -ComObject Word.Application
$word.Visible = $false
try {
    $docPath = (Resolve-Path "docs/official/DATN_PhanQuocTuan.docx").Path
    $doc = $word.Documents.Open($docPath)
    Write-Output "Updating TOC and TOF fields in Word..."
    foreach ($toc in $doc.TablesOfContents) {
        $toc.Update()
    }
    foreach ($tof in $doc.TablesOfFigures) {
        $tof.Update()
    }
    $doc.Save()
    Write-Output "TOC and TOF updated and saved successfully!"
    $doc.Close([ref]$false)
} catch {
    Write-Output ("FAILED: " + $_.Exception.ToString())
} finally {
    $word.Quit()
}
