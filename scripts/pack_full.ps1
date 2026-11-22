
$src = 'D:\DATN\gen-lowcode-app\docs\official\build_thesis\*'
$zip = 'D:\DATN\gen-lowcode-app\docs\official\full_thesis.zip'
Compress-Archive -Path $src -DestinationPath $zip -Force
Copy-Item -Path $zip -Destination 'D:\DATN\gen-lowcode-app\docs\official\DATN_PhanQuocTuan_Final.docx' -Force
try {
    Copy-Item -Path $zip -Destination 'D:\DATN\gen-lowcode-app\docs\official\DATN_PhanQuocTuan.docx' -Force
} catch {
    Write-Output "Note: Target file locked, written to FinalDocx."
}
Remove-Item -Path $zip -Force
