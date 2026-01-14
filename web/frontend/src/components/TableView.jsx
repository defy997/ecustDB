import React, { useEffect, useState } from "react";
import { Card, Table, Button, Space, Drawer, message } from "antd";
import { runSQL, execSQL } from "../api";
import RowEditor from "./RowEditor";

function parseTableOutput(text) {
  if (!text) return { columns: [], rows: [] };
  const lines = text
    .split("\n")
    .map((l) => l.replace(/\r/g, "").trim())
    .filter((l) => l && !l.toLowerCase().startsWith("[exit]"));

  // If contains '|' use it as separator (common ascii table)
  if (lines.some((l) => l.includes("|"))) {
    // find header line (first with |)
    const headerIdx = lines.findIndex((l) => l.includes("|"));
    const header = lines[headerIdx].split("|").map((c) => c.trim()).filter(Boolean);
    const dataLines = lines.slice(headerIdx + 1).filter((l) => !/^-+\s*$/.test(l));
    const rows = dataLines.map((l, idx) => {
      const cols = l.split("|").map((c) => c.trim()).filter(Boolean);
      const obj = {};
      header.forEach((h, i) => {
        obj[h || `col${i}`] = cols[i] || "";
      });
      obj.__rowid = idx;
      return obj;
    });
    return { columns: header, rows };
  }

  // fallback: simple whitespace-separated table
  if (lines.length >= 2) {
    const header = lines[0].split(/\s+/).filter(Boolean);
    const dataLines = lines.slice(1);
    const rows = dataLines.map((l, idx) => {
      const tokens = l.split(/\s+/);
      const obj = {};
      header.forEach((h, i) => {
        obj[h] = tokens[i] || "";
      });
      obj.__rowid = idx;
      return obj;
    });
    return { columns: header, rows };
  }

  // last fallback: single-column lines
  return {
    columns: ["value"],
    rows: lines.map((l, idx) => ({ value: l, __rowid: idx })),
  };
}

export default function TableView({ tableName }) {
  const [loading, setLoading] = useState(false);
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [mode, setMode] = useState("edit");

  async function load() {
    if (!tableName) return;
    setLoading(true);
    try {
      const res = await runSQL(`SELECT * FROM ${tableName} LIMIT 50;`);
      const parsed = parseTableOutput(res.stdout || "");
      setColumns(parsed.columns);
      setRows(parsed.rows);
    } catch (err) {
      message.error("加载表数据失败: " + err.message);
      setColumns([]);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableName]);

  const tableColumns = columns.map((c) => ({
    title: c,
    dataIndex: c,
    key: c,
    ellipsis: true,
  }));

  tableColumns.push({
    title: "操作",
    key: "__actions",
    render: (_text, record) => (
      <Space>
        <Button size="small" onClick={() => { setEditingRow(record); setDrawerOpen(true); }}>
          编辑
        </Button>
        <Button
          size="small"
          danger
          onClick={async () => {
            // build DELETE SQL using all non-empty columns as condition
            const conds = Object.keys(record)
              .filter((k) => k !== "__rowid")
              .map((k) => `${k}='${String(record[k]).replace(/'/g, "''")}'`)
              .join(" AND ");
            try {
              const resp = await execSQL({ sql: `DELETE FROM ${tableName} WHERE ${conds};` });
              if (resp.returncode === 0) {
                message.success("删除成功");
                load();
              } else {
                message.error("删除失败: " + (resp.stderr || resp.stdout || JSON.stringify(resp)));
              }
            } catch (e) {
              message.error("删除失败: " + e.message);
            }
          }}
        >
          删除
        </Button>
      </Space>
    ),
  });

  return (
    <Card title={tableName || "未选择表"} size="small">
      <Space style={{ marginBottom: 8 }}>
        <Button
          size="small"
          onClick={() => {
            // open insert mode
            setMode("insert");
            setEditingRow({});
            setDrawerOpen(true);
          }}
        >
          新增行
        </Button>
        <Button
          size="small"
          onClick={() => {
            // export CSV
            if (!rows || !rows.length) {
              message.info("暂无可导出的数据");
              return;
            }
            const cols = columns;
            const csv = [cols.join(",")]
              .concat(
                rows.map((r) => cols.map((c) => `"${String(r[c] || "").replace(/"/g, '""')}"`).join(","))
              )
              .join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${tableName}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          导出 CSV
        </Button>
      </Space>
      <Table
        dataSource={rows}
        columns={tableColumns}
        loading={loading}
        rowKey="__rowid"
        pagination={{ pageSize: 10 }}
        size="small"
      />
      <Drawer
        title={`${mode === "insert" ? "新增行" : "编辑行"} - ${tableName}`}
        placement="right"
        width={520}
        onClose={() => setDrawerOpen(false)}
        visible={drawerOpen}
      >
        {editingRow && (
          <RowEditor
            tableName={tableName}
            row={editingRow}
            mode={mode}
            onSaved={() => {
              setDrawerOpen(false);
              setMode("edit");
              load();
            }}
            onCancel={() => {
              setDrawerOpen(false);
              setMode("edit");
            }}
          />
        )}
      </Drawer>
    </Card>
  );
}


