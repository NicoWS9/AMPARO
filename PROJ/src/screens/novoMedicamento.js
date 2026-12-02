import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import CampoTexto from '../components/campoTexto';
import { useFormularioCadastro } from '../components/formularioCadastro';
import { useAlturaBarra } from '../components/BarraInferior';
import { useMedicamentos } from '../contexts/medicamentosContext';
import { api } from '../services/api';
import { corMedicamentos as COR, estilosMedicamentos } from '../styles/medicamentosStyles';
import { estilosNovoMedicamento as estilos } from '../styles/novoMedicamentoStyles';
import { somenteNumeros, doisDigitos, validarMedicamento, montarMedicamento } from '../utils/formularios';

const VAZIO = { nome: '', quantidade: 1, horarios: [], todosOsDias: true, dias: [] };

// 0 = domingo, igual ao getDay() do JavaScript e ao que o servidor grava
const DIAS = [
  { numero: 0, letra: 'D', nome: 'Domingo' },
  { numero: 1, letra: 'S', nome: 'Segunda' },
  { numero: 2, letra: 'T', nome: 'Terça' },
  { numero: 3, letra: 'Q', nome: 'Quarta' },
  { numero: 4, letra: 'Q', nome: 'Quinta' },
  { numero: 5, letra: 'S', nome: 'Sexta' },
  { numero: 6, letra: 'S', nome: 'Sábado' },
];

// Soma o passo e dá a volta no relógio: 23 + 1 -> 0, 00 - 5 -> 55
const girar = (valor, passo, limite) => (valor + passo + limite) % limite;
// O que foi digitado, sem passar do máximo: '7' -> 7, '75' (minutos) -> 59
const limitar = (texto, maximo) => Math.min(Number(texto) || 0, maximo);

// Botão de opção (dias): azul cheio quando escolhido
function Opcao({ texto, ativo, onPress, estilo, rotulo }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? texto}
      accessibilityState={{ selected: ativo }}
      style={[estilo, ativo && estilos.opcaoAtiva]}
    >
      <Text style={[estilos.textoOpcao, ativo && estilos.textoOpcaoAtiva]}>{texto}</Text>
    </Pressable>
  );
}

// Uma coluna do relógio: seta para cima, número que dá para digitar, seta para baixo
function ColunaRelogio({ valor, setValor, maximo, passo, legenda }) {
  const mudar = (sinal) => setValor(doisDigitos(girar(limitar(valor, maximo), sinal * passo, maximo + 1)));
  return (
    <View style={estilos.coluna}>
      <Pressable onPress={() => mudar(1)} style={estilos.seta} accessibilityLabel={`Aumentar ${legenda}`}>
        <Ionicons name="chevron-up" size={20} color={COR.marinho} />
      </Pressable>
      <TextInput
        value={valor}
        onChangeText={(t) => setValor(somenteNumeros(t))}
        onBlur={() => setValor(doisDigitos(limitar(valor, maximo)))}
        keyboardType="number-pad"
        maxLength={2}
        selectTextOnFocus
        accessibilityLabel={legenda}
        style={estilos.digitos}
      />
      <Pressable onPress={() => mudar(-1)} style={estilos.seta} accessibilityLabel={`Diminuir ${legenda}`}>
        <Ionicons name="chevron-down" size={20} color={COR.marinho} />
      </Pressable>
      <Text style={estilos.legenda}>{legenda}</Text>
    </View>
  );
}

function Formulario({ navigation, aoSalvar }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const { recarregar } = useMedicamentos();

  // Mesmo "motor" dos cadastros: valida, bloqueia toque duplo e mostra os erros do servidor
  const form = useFormularioCadastro({
    inicial: VAZIO,
    validar: validarMedicamento,
    montar: montarMedicamento,
    onCadastrar: async (pacote) => {
      const resultado = await api.criarMedicamento(pacote);
      if (resultado.ok) {
        recarregar(); // a lista das telas Início e Medicamentos já mostra o remédio novo
        aoSalvar();
        navigation.goBack();
      }
      return resultado;
    },
  });
  const { dados, erros, mudar } = form;

  const [hora, setHora] = useState('08');
  const [minuto, setMinuto] = useState('00');
  const [erroHorario, setErroHorario] = useState('');
  const novoHorario = `${doisDigitos(limitar(hora, 23))}:${doisDigitos(limitar(minuto, 59))}`;

  const adicionarHorario = () => {
    if (dados.horarios.includes(novoHorario)) {
      setErroHorario('Esse horário já está na lista.');
      return;
    }
    setErroHorario('');
    mudar('horarios', [...dados.horarios, novoHorario].sort()); // 'HH:MM' em ordem de texto = ordem do relógio
  };

  const alternarDia = (numero) =>
    mudar(
      'dias',
      dados.dias.includes(numero) ? dados.dias.filter((d) => d !== numero) : [...dados.dias, numero]
    );

  const plural = dados.quantidade === 1 ? 'comprimido' : 'comprimidos';

  return (
    <KeyboardAvoidingView style={estilos.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: insets.top + 12, paddingBottom: alturaBarra + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={estilos.cabecalho}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[estilosMedicamentos.botaoCircular, { marginBottom: 0 }]}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <Ionicons name="chevron-back" size={22} color={COR.texto} />
          </Pressable>
          <View>
            <Text style={estilos.passo}>PASSO ÚNICO</Text>
            <Text style={estilos.titulo}>Novo remédio</Text>
          </View>
        </View>

        {/* Nome */}
        <CampoTexto
          rotulo="Nome do remédio"
          valor={dados.nome}
          aoMudar={(t) => mudar('nome', t)}
          erro={erros.nome}
          placeholder="Ex.: Losartana 50 mg"
          maxLength={100}
          returnKeyType="done"
        />

        {/* Quantos por vez */}
        <View>
          <View style={estilos.cartao}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.cartaoTitulo}>Quantos por vez</Text>
              <Text style={estilos.cartaoSub}>{plural}</Text>
            </View>
            <Pressable
              onPress={() => mudar('quantidade', Math.max(1, dados.quantidade - 1))}
              style={[estilos.botaoMenos, dados.quantidade === 1 && estilos.botaoDesativado]}
              disabled={dados.quantidade === 1}
              accessibilityRole="button"
              accessibilityLabel="Um a menos"
            >
              <Ionicons name="remove" size={22} color={COR.marinho} />
            </Pressable>
            <Text style={estilos.quantidade} accessibilityLabel={`${dados.quantidade} ${plural}`}>
              {dados.quantidade}
            </Text>
            <Pressable
              onPress={() => mudar('quantidade', Math.min(10, dados.quantidade + 1))}
              style={[estilos.botaoMais, dados.quantidade === 10 && estilos.botaoDesativado]}
              disabled={dados.quantidade === 10}
              accessibilityRole="button"
              accessibilityLabel="Um a mais"
            >
              <Ionicons name="add" size={22} color={COR.branco} />
            </Pressable>
          </View>
          {erros.quantidade ? <Text style={estilos.erro}>{erros.quantidade}</Text> : null}
        </View>

        {/* Horários */}
        <View>
          <Text style={estilos.rotulo}>Horários</Text>
          {dados.horarios.map((h) => (
            <View key={h} style={estilos.linhaHorario}>
              <Text style={estilos.textoHorario}>{h}</Text>
              <Pressable
                onPress={() => mudar('horarios', dados.horarios.filter((x) => x !== h))}
                style={estilos.botaoRemover}
                accessibilityRole="button"
                accessibilityLabel={`Remover ${h}`}
              >
                <Ionicons name="close" size={18} color={COR.branco} />
                <Text style={estilos.textoRemover}>Remover</Text>
              </Pressable>
            </View>
          ))}

          <View style={estilos.seletor}>
            <Text style={estilos.seletorDica}>Digite a hora ou use os botões</Text>
            <View style={estilos.relogio}>
              <ColunaRelogio valor={hora} setValor={setHora} maximo={23} passo={1} legenda="hora" />
              <Text style={estilos.doisPontos}>:</Text>
              <ColunaRelogio valor={minuto} setValor={setMinuto} maximo={59} passo={5} legenda="minutos" />
            </View>
            <Pressable
              onPress={adicionarHorario}
              style={estilos.botaoAdicionar}
              accessibilityRole="button"
              accessibilityLabel={`Adicionar ${novoHorario}`}
            >
              <Ionicons name="add" size={22} color={COR.marinho} />
              <Text style={estilos.textoAdicionar}>Adicionar {novoHorario.replace(':', ' : ')}</Text>
            </Pressable>
          </View>
          {erroHorario || erros.horarios ? (
            <Text accessibilityLiveRegion="polite" style={estilos.erro}>
              {erroHorario || erros.horarios}
            </Text>
          ) : null}
        </View>

        {/* Dias */}
        <View>
          <Text style={estilos.rotulo}>Dias</Text>
          <View style={estilos.linhaBotoes}>
            <Opcao
              texto="Todos os dias"
              ativo={dados.todosOsDias}
              onPress={() => mudar('todosOsDias', true)}
              estilo={estilos.opcao}
            />
            <Opcao
              texto="Escolher dias"
              ativo={!dados.todosOsDias}
              onPress={() => mudar('todosOsDias', false)}
              estilo={estilos.opcao}
            />
          </View>
          {!dados.todosOsDias && (
            <View style={estilos.chips}>
              {DIAS.map((dia) => (
                <Opcao
                  key={dia.numero}
                  texto={dia.letra}
                  rotulo={dia.nome}
                  ativo={dados.dias.includes(dia.numero)}
                  onPress={() => alternarDia(dia.numero)}
                  estilo={estilos.chip}
                />
              ))}
            </View>
          )}
          {erros.dias ? <Text style={estilos.erro}>{erros.dias}</Text> : null}
        </View>

        {/* Salvar */}
        {form.erroGeral ? (
          <Text accessibilityLiveRegion="polite" style={estilos.erroGeral}>
            {form.erroGeral}
          </Text>
        ) : null}
        <Pressable
          onPress={form.cadastrar}
          disabled={form.enviando}
          accessibilityRole="button"
          accessibilityState={{ busy: form.enviando, disabled: form.enviando }}
          style={[estilos.botaoSalvar, form.enviando && estilos.botaoDesativado]}
        >
          <Text style={estilos.textoSalvar}>{form.enviando ? 'Salvando...' : 'Salvar remédio'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// As telas da barra continuam montadas depois de sair delas. Trocar a `key` depois de salvar
// recria o formulário do zero, e o próximo remédio não começa com os dados do anterior.
export default function NovoMedicamento({ navigation }) {
  const [versao, setVersao] = useState(0);
  return <Formulario key={versao} navigation={navigation} aoSalvar={() => setVersao((v) => v + 1)} />;
}
