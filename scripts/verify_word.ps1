$word = New-Object -ComObject Word.Application
$word.Visible = $false
try {
    $docPath = (Resolve-Path "docs/official/DATN_PhanQuocTuan.docx").Path
    $doc = $word.Documents.Open($docPath)
    Write-Output "SUCCESS: Microsoft Word opened DATN_PhanQuocTuan.docx cleanly with no errors!"
    $pages = $doc.ComputeStatistics([Microsoft.Office.Interop.Word.WdStatistic]::wdStatisticPages)
    $words = $doc.ComputeStatistics([Microsoft.Office.Interop.Word.WdStatistic]::wdStatisticWords)
    $paras = $doc.Paragraphs.Count
    Write-Output ("Total Pages: " + $pages)
    Write-Output ("Total Words: " + $words)
    Write-Output ("Total Paragraphs: " + $paras)
    $doc.Close([ref]$false)
} catch {
    Write-Output ("FAILED: " + $_.Exception.ToString())
} finally {
    $word.Quit()
}

