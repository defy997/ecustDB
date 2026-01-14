import React from "react";
import { Form, Input, Button, Space, message } from "antd";
import { execSQL } from "../api";

function escape(v) {
  if (v === null || v === undefined) return "NULL";
  return `'${String(v).replace(/'/g, "''")}'`;
}

export default function RowEditor({ tableName, row = {}, onSaved, onCancel, mode = "edit" }) {
  const [form] = Form.useForm();

  const initial = {};
  Object.keys(row).forEach((k) => {
    if (k === "__rowid") return;
    initial[k] = row[k];
  });

  // For insert mode, allow empty initial values; try to infer columns from existing row keys or from provided initial
  const columns = Object.keys(initial).length ? Object.keys(initial) : ["col1"];

  async function onFinish(values) {
    try {
      let sql = "";
      if (mode === "insert") {
        const keys = Object.keys(values);
        const cols = keys.join(", ");
        const vals = keys.map((k) => escape(values[k])).join(", ");
        sql = `INSERT INTO ${tableName} (${cols}) VALUES (${vals});`;
      } else {
        // update
        const sets = Object.keys(values)
          .map((k) => `${k}=${escape(values[k])}`)
          .join(", ");
        // build WHERE clause using original row values
        const conds = Object.keys(initial)
          .map((k) => `${k}=${escape(initial[k])}`)
          .join(" AND ");
        sql = `UPDATE ${tableName} SET ${sets} WHERE ${conds};`;
      }

      const res = await execSQL({ sql });
      if (res.returncode === 0) {
        message.success(mode === "insert" ? "插入成功" : "保存成功");
        onSaved();
      } else {
        message.error("操作失败: " + (res.stderr || res.stdout));
      }
    } catch (e) {
      message.error("操作失败: " + e.message);
    }
  }

  return (
    <Form form={form} initialValues={initial} layout="vertical" onFinish={onFinish}>
      {columns.map((k) => (
        <Form.Item
          label={k}
          name={k}
          key={k}
          rules={[{ required: false, whitespace: true, message: `${k} 不能为空` }]}
        >
          <Input />
        </Form.Item>
      ))}
      <Form.Item>
        <Space>
          <Button type="primary" htmlType="submit">
            {mode === "insert" ? "插入" : "保存"}
          </Button>
          <Button onClick={onCancel}>取消</Button>
        </Space>
      </Form.Item>
    </Form>
  );
}


