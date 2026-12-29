const tableSource = window.DOCUMENT_TABLES || [];
// The former 44-page draft used a different numbering and data set.
// The final 24-page report is the source of truth; its key tables are rendered
// in the relevant reader sections rather than mixing tables from two editions.
const tableGroups = {};

const textNode = (value = '') => document.createTextNode(value);

function renderCell(tag, value) {
  const cell = document.createElement(tag);
  String(value).split('\n').forEach((line, index) => {
    if (index) cell.append(document.createElement('br'));
    cell.append(textNode(line));
  });
  return cell;
}

function renderSourceTable(source) {
  const article = document.createElement('article');
  article.className = 'document-source-table';
  article.id = `source-table-${source.id}`;

  const caption = document.createElement('h3');
  caption.textContent = source.title;
  article.append(caption);

  const headers = source.rows[0] || [];

  const tableWrap = document.createElement('div');
  tableWrap.className = 'document-source-table-wrap';
  const table = document.createElement('table');
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  headers.forEach((header) => headRow.append(renderCell('th', header)));
  head.append(headRow);
  const body = document.createElement('tbody');
  table.append(head, body);
  tableWrap.append(table);
  article.append(tableWrap);

  source.rows.slice(1).forEach((row) => {
    const tr = document.createElement('tr');
    row.forEach((cell) => tr.append(renderCell('td', cell)));
    body.append(tr);
  });
  return article;
}

Object.entries(tableGroups).forEach(([name, ids]) => {
  const mount = document.querySelector(`[data-table-group="${name}"]`);
  if (!mount) return;
  const intro = document.createElement('p');
  intro.className = 'integrated-tables-intro';
  intro.textContent = 'Повні таблиці з повного файлу дослідження наведені у первісному порядку документа.';
  mount.append(intro, ...ids.map((id) => tableSource.find((table) => new RegExp(`^Таблиця\\s+${id}\\.`).test(table.title))).filter(Boolean).map(renderSourceTable));
});
