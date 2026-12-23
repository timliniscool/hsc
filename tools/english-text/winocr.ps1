Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime];$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime];$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$as=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
function Wait-Op($o,$t){$k=$as.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait();$k.Result}
$e=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if(!$e){$e=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()}
Write-Output ("engine "+$e.RecognizerLanguage.LanguageTag)
$dir=$args[0];$part=[int]$args[1];$of=[int]$args[2];$i=0
foreach($f in (Get-ChildItem "$dir\png\*.png"|sort Name)){ if(($i++ % $of) -ne $part){continue}
 $o="$dir\wo\"+$f.BaseName+".json"; if(Test-Path $o){continue}
 $s=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f.FullName)) ([Windows.Storage.StorageFile])
 $st=Wait-Op ($s.OpenAsync(0)) ([Windows.Storage.Streams.IRandomAccessStream])
 $d=Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($st)) ([Windows.Graphics.Imaging.BitmapDecoder])
 $b=Wait-Op ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
 $r=Wait-Op ($e.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult])
 $sb=New-Object Text.StringBuilder
 foreach($l in $r.Lines){foreach($w in $l.Words){$q=$w.BoundingRect;[void]$sb.AppendLine(("{0:f0}`t{1:f0}`t{2:f0}`t{3:f0}`t{4}" -f $q.X,$q.Y,$q.Width,$q.Height,$w.Text))}}
 [IO.File]::WriteAllText($o,$sb.ToString(),[Text.UTF8Encoding]::new($false));$st.Dispose()
}
Write-Output done
