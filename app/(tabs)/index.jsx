import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import { documentDirectory, writeAsStringAsync } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const CLT_INICIAL = 2;
const FIL_INICIAL = 100;

function calcItem(it, clt, fil1kg) {
  const qtd = parseFloat(it.qtd) || 0;
  const fil = parseFloat(it.filamento) || 0;
  const tempo = parseFloat(it.tempo) || 0;
  const extra = parseFloat(it.custoExtra) || 0;
  const proposta = parseFloat(it.proposta) || 0;
  const custoFil = (fil / 1000) * fil1kg;
  const custoImp = (tempo / 60) * clt;
  const custoMesa = custoFil + custoImp + extra;
  const custoUnit = qtd > 0 ? custoMesa / qtd : 0;
  return {
    custoMesa,
    custoUnit,
    custoFil, // ← adiciona essa linha
    custoImp, // ← e essa
    proposta,
    propostaUnit: qtd > 0 ? proposta / qtd : 0,
  };
}

const fmt = (n) => `R$ ${n.toFixed(2).replace(".", ",")}`;
let nextId = 10;

export default function HomeScreen() {
  const [clt, setClt] = useState(String(CLT_INICIAL));
  const [fil1kg, setFil1kg] = useState(String(FIL_INICIAL));
  const [items, setItems] = useState([
    {
      id: 1,
      nome: "Deflagra",
      qtd: "10",
      filamento: "59",
      tempo: "251",
      custoExtra: "6",
      proposta: "400",
      aberto: false,
    },
    {
      id: 2,
      nome: "CT Core Anilha",
      qtd: "11",
      filamento: "94",
      tempo: "196",
      custoExtra: "4.4",
      proposta: "250",
      aberto: false,
    },
    {
      id: 3,
      nome: "CT Core Kettlebell",
      qtd: "35",
      filamento: "186",
      tempo: "742",
      custoExtra: "14",
      proposta: "251",
      aberto: false,
    },
    {
      id: 4,
      nome: "Chaveiros Coxinha",
      qtd: "30",
      filamento: "86",
      tempo: "425",
      custoExtra: "12",
      proposta: "300",
      aberto: false,
    },
  ]);

  // ─── Carrega os dados salvos quando o app abre ───
  useEffect(() => {
    AsyncStorage.getItem("dados").then((data) => {
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.items) setItems(parsed.items);
        if (parsed.clt) setClt(parsed.clt);
        if (parsed.fil1kg) setFil1kg(parsed.fil1kg);
      }
    });
  }, []);

  // ─── Salva automaticamente sempre que algo mudar ───
  useEffect(() => {
    AsyncStorage.setItem("dados", JSON.stringify({ items, clt, fil1kg }));
  }, [items, clt, fil1kg]);

  // ─── Exporta os dados como arquivo JSON ───
  const exportarJSON = async () => {
    try {
      const dados = { clt, fil1kg, items };
      const path = (documentDirectory ?? "") + "glitch3d_backup.json";
      await writeAsStringAsync(path, JSON.stringify(dados, null, 2));
      await Sharing.shareAsync(path);
    } catch (_e) {
      Alert.alert("Erro", "Não foi possível exportar os dados.");
    }
  };

  // ─── Importa um arquivo JSON salvo anteriormente ───
  const importarJSON = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
      });
      if (result.assets?.[0]?.uri) {
        const texto = await FileSystem.readAsStringAsync(result.assets[0].uri);
        const dados = JSON.parse(texto);
        if (dados.items) setItems(dados.items);
        if (dados.clt) setClt(dados.clt);
        if (dados.fil1kg) setFil1kg(dados.fil1kg);
        Alert.alert("Sucesso", "Dados importados com sucesso!");
      }
    } catch (_e) {
      Alert.alert("Erro", "Não foi possível importar o arquivo.");
    }
  };

  const update = (id, field, val) =>
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: val } : it)),
    );

  const addItem = () =>
    setItems((prev) => [
      ...prev,
      {
        id: nextId++,
        nome: "Novo item",
        qtd: "1",
        filamento: "50",
        tempo: "60",
        custoExtra: "0",
        proposta: "0",
        aberto: true,
      },
    ]);

  const deleteItem = (id) =>
    setItems((prev) => prev.filter((it) => it.id !== id));

  const cltN = parseFloat(clt) || 2;
  const filN = parseFloat(fil1kg) || 100;
  const totais = items.reduce(
    (acc, it) => {
      const c = calcItem(it, cltN, filN);
      return {
        custo: acc.custo + c.custoMesa,
        proposta: acc.proposta + c.proposta,
      };
    },
    { custo: 0, proposta: 0 },
  );
  const lucro = totais.proposta - totais.custo;

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView style={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text style={s.headerTitle}>Glitch 3D</Text>
        </View>

        <View style={s.section}>
          <View style={s.fieldHalf}>
            <Text style={s.label}>Custo da impressora (R$/h)</Text>
            <TextInput
              style={s.input}
              value={clt}
              onChangeText={setClt}
              keyboardType="numeric"
            />
          </View>
          <View style={s.fieldHalf}>
            <Text style={s.label}>Custo do filamento 1kg (R$)</Text>
            <TextInput
              style={s.input}
              value={fil1kg}
              onChangeText={setFil1kg}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>ITENS ({items.length})</Text>
          {items.map((it) => {
            const c = calcItem(it, cltN, filN);
            return (
              <View key={it.id} style={s.card}>
                <TouchableOpacity
                  style={s.cardHeader}
                  onPress={() => update(it.id, "aberto", !it.aberto)}
                  onLongPress={() => {
                    Alert.prompt(
                      "Renomear item",
                      "Digite o novo nome:",
                      (novoNome) => {
                        if (novoNome) update(it.id, "nome", novoNome);
                      },
                      "plain-text",
                      it.nome,
                    );
                  }}
                >
                  <Text style={s.cardTitle}>{it.nome}</Text>
                </TouchableOpacity>

                {it.aberto && (
                  <View style={s.cardBody}>
                    <View style={s.row}>
                      <View style={s.fieldHalf}>
                        <Text style={s.label}>Quantidade (mesa)</Text>
                        <TextInput
                          style={s.input}
                          value={it.qtd}
                          onChangeText={(v) => update(it.id, "qtd", v)}
                          keyboardType="numeric"
                        />
                      </View>
                      <View style={s.fieldHalf}>
                        <Text style={s.label}>Filamento (g)</Text>
                        <TextInput
                          style={s.input}
                          value={it.filamento}
                          onChangeText={(v) => update(it.id, "filamento", v)}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                    <View style={s.row}>
                      <View style={s.fieldHalf}>
                        <Text style={s.label}>Tempo (min)</Text>
                        <TextInput
                          style={s.input}
                          value={it.tempo}
                          onChangeText={(v) => update(it.id, "tempo", v)}
                          keyboardType="numeric"
                        />
                      </View>
                      <View style={s.fieldHalf}>
                        <Text style={s.label}>Outros custos (R$)</Text>
                        <TextInput
                          style={s.input}
                          value={it.custoExtra}
                          onChangeText={(v) => update(it.id, "custoExtra", v)}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>

                    <View style={s.metricsGrid}>
                      <View style={s.metric}>
                        <Text style={s.mLabel}>Custo filamento</Text>
                        <Text style={s.mVal}>{fmt(c.custoFil)}</Text>
                      </View>
                      <View style={s.metric}>
                        <Text style={s.mLabel}>Custo impressão</Text>
                        <Text style={s.mVal}>{fmt(c.custoImp)}</Text>
                      </View>
                      <View style={s.metric}>
                        <Text style={s.mLabel}>Custo mesa</Text>
                        <Text style={s.mVal}>{fmt(c.custoMesa)}</Text>
                      </View>
                      <View style={s.metric}>
                        <Text style={s.mLabel}>Custo unit.</Text>
                        <Text style={s.mVal}>{fmt(c.custoUnit)}</Text>
                      </View>
                    </View>

                    <View style={s.propostaRow}>
                      <Text style={s.label}>Proposta total (R$)</Text>
                      <TextInput
                        style={[s.input, s.propostaInput]}
                        value={it.proposta}
                        onChangeText={(v) => update(it.id, "proposta", v)}
                        keyboardType="numeric"
                      />
                      <Text style={s.propostaUnit}>
                        {fmt(c.propostaUnit)}/un
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => deleteItem(it.id)}>
                      <Text style={s.deleteBtn}>Excluir item</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
          <TouchableOpacity style={s.addBtn} onPress={addItem}>
            <Text style={s.addBtnText}>+ Adicionar item</Text>
          </TouchableOpacity>
        </View>

        <View style={s.section}>
          <View style={s.totaisCard}>
            <Text style={s.sectionTitle}>RESUMO DO ORÇAMENTO</Text>
            <View style={s.totaisRow}>
              <Text style={s.totaisLabel}>Custo total</Text>
              <Text style={s.totaisVal}>{fmt(totais.custo)}</Text>
            </View>
            <View style={s.totaisRow}>
              <Text style={s.totaisLabel}>Proposta total</Text>
              <Text style={s.totaisVal}>{fmt(totais.proposta)}</Text>
            </View>
            <View style={s.totaisRow}>
              <Text style={s.totaisLabel}>Lucro estimado</Text>
              <Text style={[s.totaisVal, lucro >= 0 ? s.green : s.red]}>
                {fmt(lucro)}
              </Text>
            </View>
          </View>

          {/* ─── Botões de backup ─── */}
          <TouchableOpacity style={s.btnExportar} onPress={exportarJSON}>
            <Text style={s.btnExportarText}>📤 Exportar backup (JSON)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnImportar} onPress={importarJSON}>
            <Text style={s.btnImportarText}>📥 Importar backup (JSON)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f5f5f5" },
  scroll: { flex: 1 },
  header: { backgroundColor: "#1a1a2e", padding: 20, paddingTop: 40 },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#fff" },
  headerSub: { fontSize: 13, color: "#aaa", marginTop: 2 },
  section: { padding: 16, paddingBottom: 0 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#888",
    letterSpacing: 1,
    marginBottom: 8,
  },
  row: { flexDirection: "row", gap: 8 },
  fieldHalf: { flex: 1 },
  label: { fontSize: 12, color: "#666", marginBottom: 4 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 0.5,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
    color: "#222",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: "#e0e0e0",
    marginBottom: 10,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 8,
  },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: "500", color: "#222" },
  badgeBlue: {
    fontSize: 12,
    backgroundColor: "#e6f1fb",
    color: "#185fa5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    fontWeight: "500",
  },
  deleteBtn: {
    fontSize: 16,
    color: "#e24b4a",
    textDecorationLine: "underline",
    marginTop: 4,
  },
  chevron: { fontSize: 12, color: "#999" },
  cardBody: { paddingHorizontal: 12, paddingBottom: 12, gap: 8 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  metric: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 8,
    width: "48%",
  },
  mLabel: { fontSize: 11, color: "#888", marginBottom: 2 },
  mVal: { fontSize: 14, fontWeight: "500", color: "#222" },
  propostaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  propostaInput: { flex: 1, fontWeight: "500" },
  propostaUnit: { fontSize: 12, color: "#666" },
  addBtn: {
    borderWidth: 0.5,
    borderStyle: "dashed",
    borderColor: "#bbb",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginTop: 4,
    marginBottom: 16,
  },
  addBtnText: { color: "#888", fontSize: 13 },
  totaisCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: "#e0e0e0",
  },
  totaisRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderColor: "#f0f0f0",
  },
  totaisLabel: { fontSize: 13, color: "#666" },
  totaisVal: { fontSize: 14, fontWeight: "500", color: "#222" },
  green: { color: "#0f6e56" },
  red: { color: "#e24b4a" },
  btnExportar: {
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginBottom: 8,
  },
  btnExportarText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  btnImportar: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 0.5,
    borderColor: "#1a1a2e",
  },
  btnImportarText: { color: "#1a1a2e", fontSize: 14, fontWeight: "600" },
});
