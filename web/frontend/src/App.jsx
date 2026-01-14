import React, { useState, useEffect } from "react";
import { Layout, Input, Button, Space, Typography } from "antd";
import TableResult from "./components/TableResult";
import TableList from "./components/TableList";
import TableView from "./components/TableView";
import { runSQL } from "./api";

const { Header, Content } = Layout;
const { TextArea } = Input;
const { Title } = Typography;

export default function App() {
  const [sql, setSql] = useState("SHOW DATABASE;");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedTable, setSelectedTable] = useState(null);

  async function onRun() {
    setLoading(true);
    try {
      const data = await runSQL(sql);
      setResult(data);
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (selectedTable) {
      setSql(`SELECT * FROM ${selectedTable} LIMIT 50;`);
    }
  }, [selectedTable]);

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Header style={{ color: "#fff" }}>
        <Title style={{ color: "#fff", margin: 0 }} level={4}>
          TrivialDB 可视化
        </Title>
      </Header>
      <Layout>
        <Layout.Sider width={240} style={{ background: "#fff", padding: 12 }}>
          <TableList onSelect={(name) => setSelectedTable(name)} />
        </Layout.Sider>
        <Layout>
          <Content style={{ padding: 16 }}>
            <Space direction="vertical" style={{ width: "100%" }}>
              <TextArea
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                rows={6}
              />
              <Space>
                <Button type="primary" onClick={onRun} loading={loading}>
                  运行 SQL
                </Button>
                <Button
                  onClick={() => {
                    setSql("SHOW TABLE;");
                  }}
                >
                  显示表
                </Button>
                <Button
                  onClick={() => {
                    setSql("SHOW DATABASE;");
                  }}
                >
                  显示数据库
                </Button>
              </Space>
              <TableResult data={result} />
              {selectedTable && <TableView tableName={selectedTable} />}
            </Space>
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
}


