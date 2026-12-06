import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import CampoTexto from '../../components/campoTexto';
import { useFormularioCadastro } from '../../components/formularioCadastro';
import { useAlturaBarra } from '../../components/BarraInferior';
import { useMedicamentosOpcional } from '../../contexts/medicamentosContext';
import { api } from '../../services/api';
import { corMedicamentos as COR, estilosMedicamentos } from '../../styles/usuario/medicamentosStyles';
import { estilosNovoMedicamento as estilos } from '../../styles/usuario/novoMedicamentoStyles';
import {
  somenteNumeros,
  doisDigitos,
  calcularHorarios,
  periodoDoDia,
  ultimoDia,
  validarMedicamento,
  montarMedicamento,
  formularioDoMedicamento,
} from '../../utils/formularios';

// hora/minuto: a primeira dose do dia. intervalo: de quantas em quantas horas.
// duracao: quantos dias, ou 'continuo'. null = ainda não escolheu
const VAZIO = {
  nome: '',
  quantidade: 1,
  hora: '08',
  minuto: '00',
  intervalo: null,
  duracao: null,
  todosOsDias: true,
  dias: [],
};

// As opções da receita, em horas. 24 = 1 vez por dia
const INTERVALOS = [4, 6, 8, 12, 24];

// Por quanto tempo: um número de dias (a pessoa escolhe qualquer um, de 1 a MAX_DIAS)
// ou 'continuo' = remédio de todo dia, sem data para acabar (pressão, diabetes...)
const DIAS_INICIAIS = 7; // valor que aparece ao tocar em "Por alguns dias"
const MAX_DIAS = 365;

const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
// Data -> 'terça, 09/12'
const dataCurta = (d) => `${DIAS_SEMANA[d.getDay()]}, ${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;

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

//   inicial      - campos do formulário (VAZIO no cadastro; os do remédio na edição)
//   medicamentoId - só na edição: o remédio que vai ser alterado
//   donoNome     - só no app do familiar: o nome de quem toma o remédio (muda os textos)
function Formulario({ navigation, aoSalvar, inicial = VAZIO, medicamentoId, donoNome }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  // No app do familiar não existe a lista de remédios do dia (null): não tem o que recarregar
  const recarregar = useMedicamentosOpcional()?.recarregar;
  const editando = Boolean(medicamentoId);

  // Mesmo "motor" dos cadastros: valida, bloqueia toque duplo e mostra os erros do servidor
  const form = useFormularioCadastro({
    inicial,
    validar: validarMedicamento,
    montar: montarMedicamento,
    onCadastrar: async (pacote) => {
      const resultado = editando
        ? await api.atualizarMedicamento(medicamentoId, pacote)
        : await api.criarMedicamento(pacote);
      if (resultado.ok) {
        recarregar?.(); // a lista das telas Início e Medicamentos já mostra o remédio novo
        aoSalvar();
        navigation.goBack();
      }
      return resultado;
    },
  });
  const { dados, erros, mudar } = form;
  // "Por alguns dias" escolhido (o número pode estar vazio = 0 enquanto a pessoa digita)
  const porDias = typeof dados.duracao === 'number';
  const diasValidos = porDias && dados.duracao >= 1 && dados.duracao <= MAX_DIAS;

  // Os horários que o Amparo vai lembrar, calculados na hora (mesma conta que vai para o servidor)
  const horarios = dados.intervalo
    ? calcularHorarios(limitar(dados.hora, 23), limitar(dados.minuto, 59), dados.intervalo)
    : [];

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
            <Text style={estilos.passo}>{donoNome ? `PARA ${donoNome.toUpperCase()}` : 'PASSO ÚNICO'}</Text>
            <Text style={estilos.titulo}>{editando ? 'Editar remédio' : 'Novo remédio'}</Text>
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

        {/* Primeira dose do dia */}
        <View>
          <Text style={estilos.rotulo}>Primeira dose do dia</Text>
          <View style={estilos.seletor}>
            <Text style={estilos.seletorDica}>
              A que horas {donoNome ?? 'você'} toma o primeiro comprimido?
            </Text>
            <View style={estilos.relogio}>
              <ColunaRelogio
                valor={dados.hora}
                setValor={(v) => mudar('hora', v)}
                maximo={23}
                passo={1}
                legenda="hora"
              />
              <Text style={estilos.doisPontos}>:</Text>
              <ColunaRelogio
                valor={dados.minuto}
                setValor={(v) => mudar('minuto', v)}
                maximo={59}
                passo={5}
                legenda="minutos"
              />
            </View>
          </View>
        </View>

        {/* De quanto em quanto tempo */}
        <View>
          <Text style={[estilos.rotulo, { marginBottom: 0 }]}>De quanto em quanto tempo?</Text>
          <Text style={estilos.subrotulo}>Igual está na receita do médico</Text>
          <View style={estilos.grade}>
            {INTERVALOS.map((h) => (
              <Opcao
                key={h}
                texto={h === 24 ? '1 vez por dia' : `De ${h} em ${h} horas`}
                ativo={dados.intervalo === h}
                onPress={() => mudar('intervalo', h)}
                estilo={[estilos.opcao, estilos.opcaoGrade, h === 24 && estilos.opcaoInteira]}
              />
            ))}
          </View>
          {erros.intervalo ? (
            <Text accessibilityLiveRegion="polite" style={estilos.erro}>
              {erros.intervalo}
            </Text>
          ) : null}
        </View>

        {/* Por quanto tempo */}
        <View>
          <Text style={[estilos.rotulo, { marginBottom: 0 }]}>Por quanto tempo?</Text>
          <Text style={estilos.subrotulo}>Também está na receita</Text>
          <View style={estilos.linhaBotoes}>
            <Opcao
              texto="Por alguns dias"
              ativo={porDias}
              onPress={() => !porDias && mudar('duracao', DIAS_INICIAIS)}
              estilo={estilos.opcao}
            />
            <Opcao
              texto="Uso contínuo"
              rotulo="Uso contínuo, sem data para acabar"
              ativo={dados.duracao === 'continuo'}
              onPress={() => mudar('duracao', 'continuo')}
              estilo={estilos.opcao}
            />
          </View>

          {/* Qualquer número de dias: digita ou usa o − e o + */}
          {porDias && (
            <View style={[estilos.cartao, { marginTop: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.cartaoTitulo}>Quantos dias</Text>
                <Text style={estilos.cartaoSub}>contando hoje</Text>
              </View>
              <Pressable
                onPress={() => mudar('duracao', Math.max(1, (dados.duracao || 1) - 1))}
                style={[estilos.botaoMenos, dados.duracao <= 1 && estilos.botaoDesativado]}
                disabled={dados.duracao <= 1}
                accessibilityRole="button"
                accessibilityLabel="Um dia a menos"
              >
                <Ionicons name="remove" size={22} color={COR.marinho} />
              </Pressable>
              <TextInput
                value={dados.duracao ? String(dados.duracao) : ''}
                onChangeText={(t) => mudar('duracao', Number(somenteNumeros(t)))}
                keyboardType="number-pad"
                maxLength={3}
                selectTextOnFocus
                accessibilityLabel="Quantos dias"
                style={[estilos.quantidade, estilos.diasDigitados]}
              />
              <Pressable
                onPress={() => mudar('duracao', Math.min(MAX_DIAS, (dados.duracao || 0) + 1))}
                style={[estilos.botaoMais, dados.duracao >= MAX_DIAS && estilos.botaoDesativado]}
                disabled={dados.duracao >= MAX_DIAS}
                accessibilityRole="button"
                accessibilityLabel="Um dia a mais"
              >
                <Ionicons name="add" size={22} color={COR.branco} />
              </Pressable>
            </View>
          )}
          {erros.duracao ? (
            <Text accessibilityLiveRegion="polite" style={estilos.erro}>
              {erros.duracao}
            </Text>
          ) : null}
        </View>

        {/* Resumo: os horários que o app calculou */}
        {horarios.length > 0 && (
          <View style={estilos.resumo} accessibilityLiveRegion="polite">
            <View style={estilos.resumoTopo}>
              <Text style={estilos.resumoTitulo}>
                {donoNome ? `O Amparo vai lembrar ${donoNome} às:` : 'O Amparo vai te lembrar às:'}
              </Text>
              <Text style={estilos.resumoSelo}>
                {horarios.length === 1 ? '1 vez por dia' : `${horarios.length} vezes por dia`}
              </Text>
            </View>
            <View style={estilos.resumoHorarios}>
              {horarios.map((h) => (
                <View key={h} style={estilos.resumoHorario}>
                  <Text style={estilos.resumoHora}>{h}</Text>
                  <Text style={estilos.resumoPeriodo}>{periodoDoDia(h)}</Text>
                </View>
              ))}
            </View>
            {dados.duracao === 'continuo' || diasValidos ? (
              <Text style={estilos.resumoDuracao}>
                {dados.duracao === 'continuo'
                  ? 'Todos os dias, sem data para acabar.'
                  : dados.duracao === 1
                    ? 'Só hoje.'
                    : `Até ${dataCurta(ultimoDia(dados.duracao))} (${dados.duracao} dias, contando hoje).`}
              </Text>
            ) : null}
            <Text style={estilos.resumoRodape}>Horários calculados pelo aplicativo a partir da primeira dose.</Text>
          </View>
        )}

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
          <Text style={estilos.textoSalvar}>
            {form.enviando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Salvar remédio'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Cadastro E edição de remédio, no app do idoso e no do familiar.
// Parâmetros da navegação (todos opcionais):
//   medicamentoId - abre em modo EDITAR, já preenchido com os dados desse remédio
//   donoNome      - nome de quem toma (o familiar usa: "A que horas Maria toma...")
// As telas da barra continuam montadas depois de sair delas. Trocar a `key` depois de salvar
// (ou ao abrir outro remédio) recria o formulário do zero, sem os dados do anterior.
export default function NovoMedicamento({ navigation, route }) {
  const { medicamentoId = null, donoNome } = route?.params ?? {};
  const [versao, setVersao] = useState(0);
  const aoSalvar = () => setVersao((v) => v + 1);

  // Edição: busca o remédio e transforma nos campos do formulário
  const [carregado, setCarregado] = useState(null); // { id, inicial } do remédio aberto
  const [erro, setErro] = useState('');
  useEffect(() => {
    if (!medicamentoId) return undefined;
    let ativo = true;
    setCarregado(null);
    setErro('');
    api.buscarMedicamento(medicamentoId).then((r) => {
      if (!ativo) return;
      if (r.ok) setCarregado({ id: medicamentoId, inicial: formularioDoMedicamento(r.medicamento) });
      else setErro(r.erro);
    });
    return () => {
      ativo = false;
    };
  }, [medicamentoId, versao]);

  if (!medicamentoId) {
    return <Formulario key={`novo-${versao}`} navigation={navigation} aoSalvar={aoSalvar} donoNome={donoNome} />;
  }

  if (carregado?.id !== medicamentoId) {
    return (
      <View style={[estilos.tela, { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }]}>
        {erro ? (
          <>
            <Text style={estilos.erroGeral}>{erro}</Text>
            <Pressable onPress={() => navigation.goBack()} style={estilos.botaoSalvar} accessibilityRole="button">
              <Text style={estilos.textoSalvar}>Voltar</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator size="large" color={COR.marinho} />
        )}
      </View>
    );
  }

  return (
    <Formulario
      key={`editar-${medicamentoId}-${versao}`}
      navigation={navigation}
      aoSalvar={aoSalvar}
      inicial={carregado.inicial}
      medicamentoId={medicamentoId}
      donoNome={donoNome}
    />
  );
}
