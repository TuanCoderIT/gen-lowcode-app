
$xmlStr = [System.IO.File]::ReadAllText('D:\\DATN\\gen-lowcode-app\\docs\\official\\build_thesis\\word\\document.xml', [System.Text.Encoding]::UTF8)
try {
    $x = New-Object System.Xml.XmlDocument
    $x.LoadXml($xmlStr)
    Write-Output "SUCCESS: Full document XML is 100% valid!"
} catch {
    Write-Output "VALIDATION FAILED: " + $_.Exception.ToString()
    exit 1
}
