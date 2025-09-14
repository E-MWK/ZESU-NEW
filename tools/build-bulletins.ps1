[CmdletBinding()]
param(
  [int]$Year = 2025,
  [string]$CurriculaPath = "content/curricula/years-1-2.json",
  [switch]$MirrorToData = $true
)
$ErrorActionPreference = 'Stop'

function Ensure-Dir {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) {
    New-Item -ItemType Directory -Path $Path | Out-Null
  }
}

function Read-Json {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { return $null }
  (Get-Content -LiteralPath $Path -Raw) | ConvertFrom-Json
}

function Write-Json {
  param([Parameter(Mandatory=$true)][object]$Object, [Parameter(Mandatory=$true)][string]$Path)
  Ensure-Dir (Split-Path -Parent $Path)
  $json = $Object | ConvertTo-Json -Depth 50
  Set-Content -LiteralPath $Path -Value $json -Encoding UTF8
}

function Merge-Bulletins {
  param(
    [Parameter(Mandatory=$true)][array]$Subjects,
    [Parameter(Mandatory=$true)][string]$OutPath,
    [ref]$CreatedCount = [ref]0,
    [ref]$UpdatedCount = [ref]0
  )
  $now = (Get-Date).ToUniversalTime().ToString('o')
  $existing = Read-Json -Path $OutPath
  if ($existing -eq $null) { $existing = @() }

  # Map existing by composite key (subject|subjectEn)
  $map = @{}
  foreach ($item in $existing) {
    $key = "{0}|{1}" -f ($item.subject), ($item.subjectEn)
    if (-not $map.ContainsKey($key)) { $map[$key] = $item }
  }

  $result = New-Object System.Collections.ArrayList
  foreach ($s in $Subjects) {
    $key = "{0}|{1}" -f ($s.subject), ($s.subjectEn)
    if ($map.ContainsKey($key)) {
      $e = $map[$key]
      $obj = [ordered]@{
        subject   = $e.subject
        subjectEn = $e.subjectEn
        topics    = $(if ($e.PSObject.Properties.Name -contains 'topics') { $e.topics } else { "" })
        links     = $(if ($e.PSObject.Properties.Name -contains 'links') { $e.links } else { @() })
        updatedAt = $now
      }
      [void]$result.Add($obj)
      $map.Remove($key) | Out-Null
    } else {
      $obj = [ordered]@{
        subject   = $s.subject
        subjectEn = $s.subjectEn
        topics    = ""
        links     = @()
        updatedAt = $now
      }
      [void]$result.Add($obj)
    }
  }

  # Preserve any extra existing items (do not delete old data)
  foreach ($remaining in $map.Values) {
    [void]$result.Add($remaining)
  }

  $wasExisting = Test-Path -LiteralPath $OutPath
  Write-Json -Object $result -Path $OutPath
  if ($wasExisting) { $UpdatedCount.Value++ } else { $CreatedCount.Value++ }
}

function Merge-BulletinsToData {
  param(
    [Parameter(Mandatory=$true)][array]$Subjects,
    [Parameter(Mandatory=$true)][string]$Slug,
    [Parameter(Mandatory=$true)][int]$AcademicYearIdx, # 1 or 2 (use 1 for prep)
    [Parameter(Mandatory=$true)][int]$SemesterIdx,      # 1 or 2
    [Parameter(Mandatory=$true)][int]$WeekIdx,
    [ref]$CreatedCount = [ref]0,
    [ref]$UpdatedCount = [ref]0
  )
  $fn = "{0}_{1}_{2}_{3}.json" -f $Slug, $AcademicYearIdx, $SemesterIdx, $WeekIdx
  $outPath = Join-Path 'data/bulletins' $fn
  Merge-Bulletins -Subjects $Subjects -OutPath $outPath -CreatedCount $CreatedCount -UpdatedCount $UpdatedCount | Out-Null
}

function Get-PrepSubjects {
  param([object]$Data, [string]$Sem) # 's1' or 's2'
  if (-not $Data.prep) { return @() }
  switch ($Sem.ToLower()) {
    's1' { return $Data.prep.s1, $Data.prep.semester_1 | Where-Object { $_ } | Select-Object -First 1 }
    's2' { return $Data.prep.s2, $Data.prep.semester_2 | Where-Object { $_ } | Select-Object -First 1 }
    default { return @() }
  }
}

function Get-DeptSubjects {
  param([object]$Dept, [string]$YearKey, [string]$Sem) # YearKey: 'y1'|'y2' or 'year_1'|'year_2'
  if (-not $Dept) { return @() }
  $y = $null
  if ($YearKey -in 'y1','year_1') {
    $y = $Dept.y1; if (-not $y) { $y = $Dept.year_1 }
  } elseif ($YearKey -in 'y2','year_2') {
    $y = $Dept.y2; if (-not $y) { $y = $Dept.year_2 }
  }
  if (-not $y) { return @() }
  switch ($Sem.ToLower()) {
    's1' { return $y.s1, $y.semester_1 | Where-Object { $_ } | Select-Object -First 1 }
    's2' { return $y.s2, $y.semester_2 | Where-Object { $_ } | Select-Object -First 1 }
    default { return @() }
  }
}

Write-Host "Loading curricula from $CurriculaPath" -ForegroundColor Cyan
$data = Read-Json -Path $CurriculaPath
if (-not $data) { throw "Curricula file not found: $CurriculaPath" }

$base = Join-Path "content" "bulletins" | Join-Path -ChildPath "$Year"

${createdS2} = 0; ${updatedS2} = 0

# Preparatory S2
$prepS2 = Get-PrepSubjects -Data $data -Sem 's2'
if ($prepS2) {
  for ($w = 1; $w -le 15; $w++) {
    $week = ('week-{0:d2}' -f $w)
    $outPath = Join-Path $base (Join-Path 'prep' (Join-Path 's2' (Join-Path $week 'prep.json')))
    Merge-Bulletins -Subjects $prepS2 -OutPath $outPath -CreatedCount ([ref]$createdS2) -UpdatedCount ([ref]$updatedS2)
    if ($MirrorToData) { Merge-BulletinsToData -Subjects $prepS2 -Slug 'prep' -AcademicYearIdx 1 -SemesterIdx 2 -WeekIdx $w | Out-Null }
  }
}

$slugs = @('electrical','electronics','cs','mechanical-power','mechanical-production','civil','architecture')
foreach ($slug in $slugs) {
  $dept = $data.PSObject.Properties[$slug].Value
  if (-not $dept) { continue }

  # Year 1, S2
  $y1s2 = Get-DeptSubjects -Dept $dept -YearKey 'y1' -Sem 's2'
  if ($y1s2) {
    for ($w = 1; $w -le 15; $w++) {
      $week = ('week-{0:d2}' -f $w)
      $outPath = Join-Path $base (Join-Path 'y1' (Join-Path 's2' (Join-Path $week ("{0}.json" -f $slug))))
      Merge-Bulletins -Subjects $y1s2 -OutPath $outPath -CreatedCount ([ref]$createdS2) -UpdatedCount ([ref]$updatedS2)
      if ($MirrorToData) { Merge-BulletinsToData -Subjects $y1s2 -Slug $slug -AcademicYearIdx 1 -SemesterIdx 2 -WeekIdx $w | Out-Null }
    }
  }
  # Year 2, S2
  $y2s2 = Get-DeptSubjects -Dept $dept -YearKey 'y2' -Sem 's2'
  if ($y2s2) {
    for ($w = 1; $w -le 15; $w++) {
      $week = ('week-{0:d2}' -f $w)
      $outPath = Join-Path $base (Join-Path 'y2' (Join-Path 's2' (Join-Path $week ("{0}.json" -f $slug))))
      Merge-Bulletins -Subjects $y2s2 -OutPath $outPath -CreatedCount ([ref]$createdS2) -UpdatedCount ([ref]$updatedS2)
      if ($MirrorToData) { Merge-BulletinsToData -Subjects $y2s2 -Slug $slug -AcademicYearIdx 2 -SemesterIdx 2 -WeekIdx $w | Out-Null }
    }
  }
}

# Alerts scaffolding
$alertsCreated = 0
function Ensure-EmptyArrayFile { param([string]$p) if (-not (Test-Path -LiteralPath $p)) { Ensure-Dir (Split-Path -Parent $p); Set-Content -LiteralPath $p -Value "[]" -Encoding UTF8; $script:alertsCreated++ } }
Ensure-EmptyArrayFile -p (Join-Path 'content/alerts/prep' 'prep.json')
foreach ($slug in $slugs) {
  Ensure-EmptyArrayFile -p (Join-Path (Join-Path 'content/alerts' $slug) 'year-1.json')
  Ensure-EmptyArrayFile -p (Join-Path (Join-Path 'content/alerts' $slug) 'year-2.json')
}

Write-Host "Bulletins S2 generation/merge complete for $Year (weeks 01-15)." -ForegroundColor Green
Write-Host ("S2 files -> Created: {0}, Updated: {1}" -f $createdS2, $updatedS2) -ForegroundColor Green
Write-Host ("Alerts files created: {0}" -f $alertsCreated) -ForegroundColor Green
