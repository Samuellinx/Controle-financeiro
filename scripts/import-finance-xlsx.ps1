param(
  [string]$WorkbookPath = "C:\Users\Samuel\Desktop\Controle financeiro 2025.xlsx",
  [string]$UserEmail = "",
  [string]$Container = "controle-financeiro-postgres",
  [string]$DbUser = "",
  [string]$DbName = "",
  [switch]$KeepExistingImported
)

$ErrorActionPreference = "Stop"

function Read-DotEnv {
  $envPath = Join-Path (Get-Location) ".env"
  $values = @{}

  if (Test-Path $envPath) {
    foreach ($line in Get-Content $envPath) {
      if ($line -match "^\s*([^#][^=]+)=(.*)$") {
        $key = $matches[1].Trim()
        $value = $matches[2].Trim().Trim('"').Trim("'")
        $values[$key] = $value
      }
    }
  }

  return $values
}

function Sql-String([AllowNull()][string]$value) {
  if ([string]::IsNullOrWhiteSpace($value)) {
    return "NULL"
  }

  return "'" + ($value -replace "'", "''") + "'"
}

function Sql-Number($value) {
  if ($null -eq $value -or $value -eq "") {
    return "NULL"
  }

  return ([decimal]$value).ToString([Globalization.CultureInfo]::InvariantCulture)
}

function New-ImportId([string]$prefix, [string]$key) {
  $bytes = [Text.Encoding]::UTF8.GetBytes($key)
  $sha = [Security.Cryptography.SHA1]::Create()
  $hash = ($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString("x2") }) -join ""
  return "$prefix$($hash.Substring(0, 24))"
}

function Is-Number($value) {
  if ($null -eq $value -or $value -eq "") {
    return $false
  }

  $normalized = Normalize-NumberString $value
  if ($normalized -notmatch "^[+-]?\d+(\.\d+)?$") {
    return $false
  }
  $out = 0.0
  return [double]::TryParse(
    $normalized,
    [Globalization.NumberStyles]::Any,
    [Globalization.CultureInfo]::InvariantCulture,
    [ref]$out
  )
}

function To-Number($value) {
  $normalized = Normalize-NumberString $value
  if ($normalized -notmatch "^[+-]?\d+(\.\d+)?$") {
    throw "Numero invalido na planilha: '$value'"
  }
  $out = 0.0
  if ([double]::TryParse(
    $normalized,
    [Globalization.NumberStyles]::Any,
    [Globalization.CultureInfo]::InvariantCulture,
    [ref]$out
  )) {
    return $out
  }

  throw "Numero invalido na planilha: '$value'"
}

function Normalize-NumberString($value) {
  $text = ([string]$value).Trim()
  $text = $text -replace "R\$", ""
  $text = $text -replace "\s", ""

  if ($text.Contains(",") -and -not $text.Contains(".")) {
    $text = $text.Replace(",", ".")
  } elseif ($text.Contains(",") -and $text.Contains(".")) {
    $text = $text.Replace(".", "").Replace(",", ".")
  }

  return $text
}

function Excel-Date($serial) {
  try {
    return [DateTime]::FromOADate([double]$serial).Date
  } catch {
    throw "Data serial Excel invalida: '$serial'"
  }
}

function Resolve-Date($raw, [DateTime]$monthDate) {
  if (Is-Number $raw) {
    $number = To-Number $raw

    if ($number -gt 30000) {
      return Excel-Date $number
    }

    if ($number -ge 1 -and $number -le 31) {
      $day = [Math]::Min([int]$number, [DateTime]::DaysInMonth($monthDate.Year, $monthDate.Month))
      return [DateTime]::new($monthDate.Year, $monthDate.Month, $day)
    }
  }

  return $monthDate
}

function Status-For-Date([DateTime]$date, [string]$installment) {
  if ($installment -match "confirmar") {
    return "PENDING"
  }

  if ($date.Date -gt (Get-Date).Date) {
    return "PENDING"
  }

  return "PAID"
}

function Payment-For-Title([string]$title) {
  $text = $title.ToLowerInvariant()

  if ($text -match "fatura|cartao|nubank|itau|inter|renner") {
    return "CREDIT_CARD"
  }

  if ($text -match "pix") {
    return "PIX"
  }

  if ($text -match "dinheiro") {
    return "CASH"
  }

  return "OTHER"
}

function Is-Reserve-Title([string]$title) {
  $text = ($title.ToLowerInvariant().Normalize([Text.NormalizationForm]::FormD) -replace "\p{Mn}", "")
  return $text -match "reserva|guardar|guardado|caixinha"
}

function Category-For([string]$title, [string]$type) {
  $text = ($title.ToLowerInvariant().Normalize([Text.NormalizationForm]::FormD) -replace "\p{Mn}", "")

  if ($type -eq "INCOME") {
    if ($text -match "salario") { return "Salario" }
    if ($text -match "vale") { return "Vale" }
    if ($text -match "ppr|plr|decimo|fgts|ferias|venda|retorno|guardado") { return "Extras" }
    return "Receitas"
  }

  if ($text -match "gasolina|pneu|carro|seguro|documento") { return "Transporte" }
  if ($text -match "internet|condominio|luz|iptu|financiamento") { return "Moradia" }
  if ($text -match "emprestimo|emp\.") { return "Emprestimos" }
  if ($text -match "mercado|padaria|marmita|ifood|pizza|sushi|cooper") { return "Alimentacao" }
  if ($text -match "faculdade|curso") { return "Educacao" }
  if ($text -match "remedio|farmacia|saude") { return "Saude" }
  if ($text -match "racao|mia|agro|cobasi|animais") { return "Pets" }
  if ($text -match "casamento|presentes|alian") { return "Casamento" }
  if ($text -match "praia|show|lazer|4 amigos") { return "Lazer" }
  if ($text -match "roupa|cabelo|tatuagem|celular") { return "Pessoal" }

  return "Outros"
}

function Color-For-Category([string]$category) {
  $colors = @{
    "Alimentacao" = "#059669"
    "Moradia" = "#2563eb"
    "Transporte" = "#7c3aed"
    "Saude" = "#dc2626"
    "Lazer" = "#ea580c"
    "Emprestimos" = "#9333ea"
    "Educacao" = "#0891b2"
    "Pets" = "#65a30d"
    "Casamento" = "#db2777"
    "Reserva" = "#0f766e"
    "Pessoal" = "#ca8a04"
    "Salario" = "#16a34a"
    "Vale" = "#0284c7"
    "Extras" = "#059669"
    "Receitas" = "#15803d"
    "Outros" = "#71717a"
  }

  if ($colors.ContainsKey($category)) {
    return $colors[$category]
  }

  return "#71717a"
}

function Column-Number([string]$column) {
  $n = 0
  foreach ($char in $column.ToCharArray()) {
    $n = $n * 26 + ([int][char]::ToUpperInvariant($char) - [int][char]'A' + 1)
  }
  return $n
}

function Next-Column([string]$column, [int]$offset = 1) {
  $number = Column-Number $column
  $number += $offset
  $name = ""

  while ($number -gt 0) {
    $mod = ($number - 1) % 26
    $name = [char]([int][char]'A' + $mod) + $name
    $number = [Math]::Floor(($number - 1) / 26)
  }

  return $name
}

function Read-Workbook([string]$path) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead($path)

  try {
    [xml]$workbookXml = (New-Object IO.StreamReader(($zip.GetEntry("xl/workbook.xml")).Open())).ReadToEnd()
    [xml]$relsXml = (New-Object IO.StreamReader(($zip.GetEntry("xl/_rels/workbook.xml.rels")).Open())).ReadToEnd()

    $shared = @()
    $sharedEntry = $zip.GetEntry("xl/sharedStrings.xml")
    if ($sharedEntry) {
      [xml]$sharedXml = (New-Object IO.StreamReader($sharedEntry.Open())).ReadToEnd()
      foreach ($si in $sharedXml.sst.si) {
        $shared += [string]$si.InnerText
      }
    }

    $rels = @{}
    foreach ($rel in $relsXml.Relationships.Relationship) {
      $rels[$rel.Id] = $rel.Target
    }

    $workbook = @{}

    foreach ($sheet in $workbookXml.workbook.sheets.sheet) {
      $rid = $sheet.GetAttribute("id", "http://schemas.openxmlformats.org/officeDocument/2006/relationships")
      $entryPath = "xl/" + $rels[$rid]
      [xml]$sheetXml = (New-Object IO.StreamReader(($zip.GetEntry($entryPath)).Open())).ReadToEnd()
      $rows = @{}

      foreach ($row in @($sheetXml.worksheet.sheetData.row)) {
        $cells = @{}
        foreach ($cell in @($row.c)) {
          $value = [string]$cell.v
          if ($cell.t -eq "s" -and $value -ne "") {
            $value = $shared[[int]$value]
          } elseif ($cell.t -eq "inlineStr") {
            $value = [string]$cell.InnerText
          }

          $column = ([regex]::Match($cell.r, "^[A-Z]+")).Value
          $cells[$column] = $value
        }
        $rows[[int]$row.r] = $cells
      }

      $workbook[$sheet.name.Trim()] = $rows
    }

    return $workbook
  } finally {
    $zip.Dispose()
  }
}

function Cell($rows, [int]$row, [string]$column) {
  if ($rows.ContainsKey($row) -and $rows[$row].ContainsKey($column)) {
    return ([string]$rows[$row][$column]).Trim()
  }

  return ""
}

function Find-HeaderColumn($cells, [string]$pattern) {
  foreach ($entry in $cells.GetEnumerator()) {
    if ([string]$entry.Value -match $pattern) {
      return $entry.Key
    }
  }

  return ""
}

function Add-Transaction(
  [System.Collections.Generic.List[object]]$transactions,
  [string]$sheet,
  [int]$row,
  [string]$kind,
  [string]$title,
  [double]$amount,
  [DateTime]$date,
  [string]$person,
  [string]$installment,
  [string]$notes,
  [string]$sourceColumn
) {
  if ([string]::IsNullOrWhiteSpace($title) -or $amount -le 0) {
    return
  }

  $type = if ($kind -eq "INCOME") { "INCOME" } else { "EXPENSE" }
  $category = Category-For $title $type
  $payment = if ($type -eq "EXPENSE") { Payment-For-Title $title } else { "OTHER" }
  $status = Status-For-Date $date $installment
  $importKey = "xlsx:${sheet}:${row}:${kind}:${sourceColumn}"

  $transactions.Add([pscustomobject]@{
    ImportKey = $importKey
    Id = New-ImportId "imp_exp_" $importKey
    Sheet = $sheet
    Row = $row
    SourceColumn = $sourceColumn
    Title = $title.Trim()
    Amount = [Math]::Round($amount, 2)
    Date = $date
    Type = $type
    Status = $status
    Category = $category
    CategoryColor = Color-For-Category $category
    PaymentMethod = $payment
    Person = $person
    Installment = $installment
    Notes = $notes
  })
}

function Add-Reserve(
  [System.Collections.Generic.List[object]]$reserves,
  [string]$sheet,
  [int]$row,
  [string]$title,
  [double]$amount,
  [DateTime]$date,
  [string]$person,
  [string]$installment,
  [string]$notes,
  [string]$sourceColumn
) {
  if ([string]::IsNullOrWhiteSpace($title) -or $amount -le 0) {
    return
  }

  $importKey = "xlsx:${sheet}:${row}:SAVING:${sourceColumn}"

  $reserves.Add([pscustomobject]@{
    ImportKey = $importKey
    Id = New-ImportId "imp_res_" $importKey
    Sheet = $sheet
    Row = $row
    SourceColumn = $sourceColumn
    Title = $title.Trim()
    Amount = [Math]::Round($amount, 2)
    Date = $date
    Person = $person
    Installment = $installment
    Notes = $notes
  })
}

function Parse-Year-Sheet($sheetName, $rows) {
  $transactions = [System.Collections.Generic.List[object]]::new()
  $reserves = [System.Collections.Generic.List[object]]::new()
  $notes = [System.Collections.Generic.List[object]]::new()
  $headerRows = @()

  foreach ($rowNumber in ($rows.Keys | Sort-Object)) {
    foreach ($entry in $rows[$rowNumber].GetEnumerator()) {
      if ([string]$entry.Value -eq "Valores") {
        $headerRows += [int]$rowNumber
      }
    }
  }

  $headerRows = $headerRows | Sort-Object -Unique

  for ($i = 0; $i -lt $headerRows.Count; $i++) {
    $headerRow = [int]$headerRows[$i]
    $nextHeader = if ($i + 1 -lt $headerRows.Count) { [int]$headerRows[$i + 1] } else { 99999 }
    $headers = $rows[$headerRow]
    $valueCol = Find-HeaderColumn $headers "^Valores$"
    $installmentCol = Find-HeaderColumn $headers "parcela"
    $sourceCol = Find-HeaderColumn $headers "Fonte gastos"
    $dateCol = Find-HeaderColumn $headers "^Data$"
    $personCol = Find-HeaderColumn $headers "Pessoa"
    $incomeValueCol = Find-HeaderColumn $headers "Salario liquido|Valores a receber"
    $incomeRefCol = if ($incomeValueCol) { Next-Column $incomeValueCol 1 } else { "" }
    $savingValueCol = Find-HeaderColumn $headers "Guardar|reserva"
    $savingRefCol = if ($savingValueCol) { Next-Column $savingValueCol 1 } else { "" }
    $monthRaw = Cell $rows ($headerRow - 1) $valueCol
    if (-not (Is-Number $monthRaw)) {
      foreach ($entry in $rows[$headerRow - 1].GetEnumerator()) {
        if ((Is-Number $entry.Value) -and ((To-Number $entry.Value) -gt 30000)) {
          $monthRaw = $entry.Value
          break
        }
      }
    }

    if (-not (Is-Number $monthRaw)) {
      continue
    }

    $monthDate = Excel-Date $monthRaw

    for ($row = $headerRow + 1; $row -lt $nextHeader; $row++) {
      $title = Cell $rows $row $sourceCol
      $amountRaw = Cell $rows $row $valueCol
      if ($title -and (Is-Number $amountRaw)) {
        $dateRaw = Cell $rows $row $dateCol
        $date = Resolve-Date $dateRaw $monthDate
        $person = Cell $rows $row $personCol
        $installment = if ($installmentCol) { Cell $rows $row $installmentCol } else { "" }
        $extraNotes = @()
        if ($dateRaw -and $dateRaw -notmatch "^\d+(\.\d+)?$") { $extraNotes += "Data original: $dateRaw" }
        if (Is-Reserve-Title $title) {
          Add-Reserve $reserves $sheetName $row $title (To-Number $amountRaw) $date $person $installment ($extraNotes -join "`n") $valueCol
        } else {
          Add-Transaction $transactions $sheetName $row "EXPENSE" $title (To-Number $amountRaw) $date $person $installment ($extraNotes -join "`n") $valueCol
        }
      }

      if ($incomeValueCol) {
        $incomeAmountRaw = Cell $rows $row $incomeValueCol
        $incomeTitle = Cell $rows $row $incomeRefCol
        if ($incomeTitle -and (Is-Number $incomeAmountRaw)) {
          Add-Transaction $transactions $sheetName $row "INCOME" $incomeTitle (To-Number $incomeAmountRaw) $monthDate "" "" "" $incomeValueCol
        }
      }

      if ($savingValueCol) {
        $savingAmountRaw = Cell $rows $row $savingValueCol
        $savingTitle = Cell $rows $row $savingRefCol
        if ($savingTitle -and (Is-Number $savingAmountRaw)) {
          Add-Reserve $reserves $sheetName $row "Reserva - $savingTitle" (To-Number $savingAmountRaw) $monthDate "" "" "" $savingValueCol
        }
      }
    }
  }

  foreach ($extraStart in @("H", "M")) {
    $amountCol = Next-Column $extraStart 1
    $dateCol = Next-Column $extraStart 2
    foreach ($row in ($rows.Keys | Sort-Object)) {
      $title = Cell $rows $row $extraStart
      $amountRaw = Cell $rows $row $amountCol
      if (-not $title -or -not (Is-Number $amountRaw)) {
        continue
      }
      if ($title -match "^total:?$") {
        continue
      }

      $dateRaw = Cell $rows $row $dateCol
      $date = if ((Is-Number $dateRaw) -and ((To-Number $dateRaw) -gt 30000)) { Excel-Date $dateRaw } else { [DateTime]::new([int]$sheetName, 1, 1) }
      $kind = if ($title.ToLowerInvariant() -match "documento|iptu|despesa|faculdade|carro|pneu|seguro") { "EXPENSE" } else { "INCOME" }
      if (Is-Reserve-Title $title) {
        Add-Reserve $reserves $sheetName $row $title (To-Number $amountRaw) $date "" "" "Bloco extras do ano." $extraStart
      } else {
        Add-Transaction $transactions $sheetName $row "EXTRA_$kind" $title (To-Number $amountRaw) $date "" "" "Bloco extras do ano." $extraStart
      }
    }
  }

  foreach ($row in ($rows.Keys | Sort-Object)) {
    if ($row -lt 290) {
      continue
    }

    $a = Cell $rows $row "A"
    $b = Cell $rows $row "B"
    $c = Cell $rows $row "C"
    $d = Cell $rows $row "D"
    $e = Cell $rows $row "E"

    if ((Is-Number $a) -and $b) {
      $title = $b
      $note = $c
      if (Is-Reserve-Title $title) {
        Add-Reserve $reserves $sheetName $row $title (To-Number $a) ([DateTime]::new([int]$sheetName, 12, 1)) $e "" $note "A"
      } else {
        Add-Transaction $transactions $sheetName $row "EXPENSE_SUMMARY" $title (To-Number $a) ([DateTime]::new([int]$sheetName, 12, 1)) $e "" $note "A"
      }
    } elseif ($a -or $b -or $c -or $d -or $e) {
      $title = if ($a) { $a } elseif ($c) { $c } else { "Resumo da planilha" }
      $value = if (Is-Number $d) { To-Number $d } elseif (Is-Number $b) { To-Number $b } else { $null }
      $noteText = (@($b, $c, $e) | Where-Object { $_ }) -join " | "
      $key = "xlsx:${sheetName}:${row}:note"
      $notes.Add([pscustomobject]@{
        ImportKey = $key
        Id = New-ImportId "imp_note_" $key
        Sheet = $sheetName
        Row = $row
        SourceColumn = "A"
        Title = $title
        Value = $value
        Note = $noteText
      })
    }
  }

  return @{
    Transactions = $transactions
    Reserves = $reserves
    Notes = $notes
  }
}

function Parse-Wedding-Sheet($rows) {
  $guests = [System.Collections.Generic.List[object]]::new()
  $tasks = [System.Collections.Generic.List[object]]::new()
  $notes = [System.Collections.Generic.List[object]]::new()
  $sheetName = "Organizacao Casamento"
  $eventDateRaw = Cell $rows 1 "E"
  $eventDate = if (Is-Number $eventDateRaw) { Excel-Date $eventDateRaw } else { $null }

  if ($eventDate) {
    $key = "xlsx:${sheetName}:1:event-date"
    $notes.Add([pscustomobject]@{
      ImportKey = $key
      Id = New-ImportId "imp_note_" $key
      Sheet = $sheetName
      Row = 1
      SourceColumn = "E"
      Title = "Data do casamento"
      Value = $null
      Note = $eventDate.ToString("yyyy-MM-dd")
    })
  }

  foreach ($row in ($rows.Keys | Sort-Object)) {
    $guestName = Cell $rows $row "A"
    $side = Cell $rows $row "B"
    $status = Cell $rows $row "C"

    if ($row -gt 1 -and $guestName) {
      $key = "xlsx:${sheetName}:${row}:guest"
      $guests.Add([pscustomobject]@{
        ImportKey = $key
        Id = New-ImportId "imp_guest_" $key
        Sheet = $sheetName
        Row = $row
        Name = $guestName
        Side = $side
        Status = $status
      })
    }

    $taskTitle = Cell $rows $row "D"
    if ($row -gt 3 -and $taskTitle) {
      $amountRaw = Cell $rows $row "E"
      $amount = if (Is-Number $amountRaw) { To-Number $amountRaw } else { $null }
      $key = "xlsx:${sheetName}:${row}:task"
      $tasks.Add([pscustomobject]@{
        ImportKey = $key
        Id = New-ImportId "imp_task_" $key
        Sheet = $sheetName
        Row = $row
        Title = $taskTitle.Trim().TrimEnd(":")
        PlannedAmount = $amount
        DueDate = $eventDate
        Notes = if ($amount) { "Valor informado na planilha." } else { "" }
      })
    }
  }

  return @{
    Guests = $guests
    Tasks = $tasks
    Notes = $notes
  }
}

function Build-Sql($userId, $transactions, $reserves, $guests, $tasks, $notes, [bool]$keepExisting) {
  $lines = [System.Collections.Generic.List[string]]::new()
  $lines.Add("BEGIN;")

  if (-not $keepExisting) {
    $lines.Add("DELETE FROM expenses WHERE user_id = $(Sql-String $userId) AND import_key LIKE 'xlsx:%';")
    $lines.Add("DELETE FROM reserve_entries WHERE user_id = $(Sql-String $userId) AND import_key LIKE 'xlsx:%';")
    $lines.Add("DELETE FROM wedding_guests WHERE user_id = $(Sql-String $userId) AND import_key LIKE 'xlsx:%';")
    $lines.Add("DELETE FROM wedding_tasks WHERE user_id = $(Sql-String $userId) AND import_key LIKE 'xlsx:%';")
    $lines.Add("DELETE FROM spreadsheet_notes WHERE user_id = $(Sql-String $userId) AND import_key LIKE 'xlsx:%';")
  }

  $categories = @{}
  foreach ($transaction in $transactions) {
    $categories["$($transaction.Category)|$($transaction.Type)"] = $transaction
  }

  foreach ($key in $categories.Keys) {
    $transaction = $categories[$key]
    $categoryId = New-ImportId "imp_cat_" "${userId}:${key}"
    $lines.Add("INSERT INTO categories (id, user_id, name, color, type, created_at, updated_at) VALUES ($(Sql-String $categoryId), $(Sql-String $userId), $(Sql-String $transaction.Category), $(Sql-String $transaction.CategoryColor), '$($transaction.Type)'::""ExpenseType"", NOW(), NOW()) ON CONFLICT (user_id, name, type) DO UPDATE SET color = EXCLUDED.color, updated_at = NOW();")
  }

  foreach ($transaction in $transactions) {
    $lines.Add("INSERT INTO expenses (id, user_id, category_id, title, amount, date, notes, person, installment, payment_method, type, status, source_sheet, source_row, source_column, import_key, imported_at, created_at, updated_at) VALUES ($(Sql-String $transaction.Id), $(Sql-String $userId), (SELECT id FROM categories WHERE user_id = $(Sql-String $userId) AND name = $(Sql-String $transaction.Category) AND type = '$($transaction.Type)'::""ExpenseType"" LIMIT 1), $(Sql-String $transaction.Title), $(Sql-Number $transaction.Amount), $(Sql-String $transaction.Date.ToString("yyyy-MM-ddT12:00:00Z")), $(Sql-String $transaction.Notes), $(Sql-String $transaction.Person), $(Sql-String $transaction.Installment), '$($transaction.PaymentMethod)'::""PaymentMethod"", '$($transaction.Type)'::""ExpenseType"", '$($transaction.Status)'::""ExpenseStatus"", $(Sql-String $transaction.Sheet), $($transaction.Row), $(Sql-String $transaction.SourceColumn), $(Sql-String $transaction.ImportKey), NOW(), NOW(), NOW()) ON CONFLICT (import_key) DO UPDATE SET title = EXCLUDED.title, amount = EXCLUDED.amount, date = EXCLUDED.date, notes = EXCLUDED.notes, person = EXCLUDED.person, installment = EXCLUDED.installment, category_id = EXCLUDED.category_id, payment_method = EXCLUDED.payment_method, type = EXCLUDED.type, status = EXCLUDED.status, imported_at = NOW(), updated_at = NOW();")
  }

  foreach ($reserve in $reserves) {
    $lines.Add("INSERT INTO reserve_entries (id, user_id, title, amount, date, notes, person, installment, source_sheet, source_row, source_column, import_key, imported_at, created_at, updated_at) VALUES ($(Sql-String $reserve.Id), $(Sql-String $userId), $(Sql-String $reserve.Title), $(Sql-Number $reserve.Amount), $(Sql-String $reserve.Date.ToString("yyyy-MM-ddT12:00:00Z")), $(Sql-String $reserve.Notes), $(Sql-String $reserve.Person), $(Sql-String $reserve.Installment), $(Sql-String $reserve.Sheet), $($reserve.Row), $(Sql-String $reserve.SourceColumn), $(Sql-String $reserve.ImportKey), NOW(), NOW(), NOW()) ON CONFLICT (import_key) DO UPDATE SET title = EXCLUDED.title, amount = EXCLUDED.amount, date = EXCLUDED.date, notes = EXCLUDED.notes, person = EXCLUDED.person, installment = EXCLUDED.installment, source_sheet = EXCLUDED.source_sheet, source_row = EXCLUDED.source_row, source_column = EXCLUDED.source_column, imported_at = NOW(), updated_at = NOW();")
  }

  foreach ($guest in $guests) {
    $lines.Add("INSERT INTO wedding_guests (id, user_id, name, side, status, source_sheet, source_row, import_key, created_at, updated_at) VALUES ($(Sql-String $guest.Id), $(Sql-String $userId), $(Sql-String $guest.Name), $(Sql-String $guest.Side), $(Sql-String $guest.Status), $(Sql-String $guest.Sheet), $($guest.Row), $(Sql-String $guest.ImportKey), NOW(), NOW()) ON CONFLICT (import_key) DO UPDATE SET name = EXCLUDED.name, side = EXCLUDED.side, status = EXCLUDED.status, updated_at = NOW();")
  }

  foreach ($task in $tasks) {
    $dueDate = if ($task.DueDate) { Sql-String $task.DueDate.ToString("yyyy-MM-ddT12:00:00Z") } else { "NULL" }
    $lines.Add("INSERT INTO wedding_tasks (id, user_id, title, planned_amount, due_date, notes, source_sheet, source_row, import_key, created_at, updated_at) VALUES ($(Sql-String $task.Id), $(Sql-String $userId), $(Sql-String $task.Title), $(Sql-Number $task.PlannedAmount), $dueDate, $(Sql-String $task.Notes), $(Sql-String $task.Sheet), $($task.Row), $(Sql-String $task.ImportKey), NOW(), NOW()) ON CONFLICT (import_key) DO UPDATE SET title = EXCLUDED.title, planned_amount = EXCLUDED.planned_amount, due_date = EXCLUDED.due_date, notes = EXCLUDED.notes, updated_at = NOW();")
  }

  foreach ($note in $notes) {
    $lines.Add("INSERT INTO spreadsheet_notes (id, user_id, title, value, note, source_sheet, source_row, source_column, import_key, created_at, updated_at) VALUES ($(Sql-String $note.Id), $(Sql-String $userId), $(Sql-String $note.Title), $(Sql-Number $note.Value), $(Sql-String $note.Note), $(Sql-String $note.Sheet), $($note.Row), $(Sql-String $note.SourceColumn), $(Sql-String $note.ImportKey), NOW(), NOW()) ON CONFLICT (import_key) DO UPDATE SET title = EXCLUDED.title, value = EXCLUDED.value, note = EXCLUDED.note, updated_at = NOW();")
  }

  $lines.Add("COMMIT;")
  return $lines -join "`n"
}

if (-not (Test-Path $WorkbookPath)) {
  throw "Planilha nao encontrada: $WorkbookPath"
}

$envValues = Read-DotEnv
if (-not $DbUser) { $DbUser = $envValues["POSTGRES_USER"] }
if (-not $DbName) { $DbName = $envValues["POSTGRES_DB"] }
if (-not $DbUser) { $DbUser = "finance_user" }
if (-not $DbName) { $DbName = "finance_db" }

$userQuery = if ($UserEmail) {
  "SELECT id FROM users WHERE email = '$($UserEmail -replace "'", "''")' LIMIT 1;"
} else {
  "SELECT id FROM users ORDER BY created_at ASC LIMIT 1;"
}

$userId = (docker exec $Container psql -U $DbUser -d $DbName -t -A -c $userQuery).Trim()
if (-not $userId) {
  throw "Nenhum usuario encontrado no banco. Faca login no site uma vez e rode o importador novamente."
}

$workbook = Read-Workbook $WorkbookPath
$allTransactions = [System.Collections.Generic.List[object]]::new()
$allReserves = [System.Collections.Generic.List[object]]::new()
$allGuests = [System.Collections.Generic.List[object]]::new()
$allTasks = [System.Collections.Generic.List[object]]::new()
$allNotes = [System.Collections.Generic.List[object]]::new()

foreach ($sheetName in @("2025", "2026", "2027")) {
  if ($workbook.ContainsKey($sheetName)) {
    $parsed = Parse-Year-Sheet $sheetName $workbook[$sheetName]
    foreach ($item in $parsed.Transactions) { $allTransactions.Add($item) }
    foreach ($item in $parsed.Reserves) { $allReserves.Add($item) }
    foreach ($item in $parsed.Notes) { $allNotes.Add($item) }
  }
}

$weddingSheetName = $workbook.Keys | Where-Object { $_ -match "Casamento" } | Select-Object -First 1
if ($weddingSheetName) {
  $parsedWedding = Parse-Wedding-Sheet $workbook[$weddingSheetName]
  foreach ($item in $parsedWedding.Guests) { $allGuests.Add($item) }
  foreach ($item in $parsedWedding.Tasks) { $allTasks.Add($item) }
  foreach ($item in $parsedWedding.Notes) { $allNotes.Add($item) }
}

$sql = Build-Sql $userId $allTransactions $allReserves $allGuests $allTasks $allNotes ([bool]$KeepExistingImported)
$tempSql = Join-Path $env:TEMP ("controle-financeiro-import-" + [Guid]::NewGuid().ToString("N") + ".sql")
$sql | Set-Content -LiteralPath $tempSql -Encoding UTF8

try {
  Get-Content -LiteralPath $tempSql | docker exec -i $Container psql -U $DbUser -d $DbName -v ON_ERROR_STOP=1
} finally {
  Remove-Item -LiteralPath $tempSql -Force -ErrorAction SilentlyContinue
}

Write-Host "Importacao concluida."
Write-Host "Lancamentos: $($allTransactions.Count)"
Write-Host "Reservas: $($allReserves.Count)"
Write-Host "Convidados: $($allGuests.Count)"
Write-Host "Tarefas casamento: $($allTasks.Count)"
Write-Host "Notas: $($allNotes.Count)"
