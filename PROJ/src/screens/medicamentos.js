import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useMedicamentos } from '../contexts/medicamentosContext';
import { corMedicamentos as COR, estilosMedicamentos as estilos } from '../styles/medicamentosStyles';

const MESES = [
  'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
  'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
];

// ---------- Anel de progresso (só com Views, sem biblioteca extra) ----------
function AnelProgresso({ progresso, tamanho = 56, espessura = 6, children }) {
  const p = Math.max(0, Math.min(1, progresso));
  const metade = tamanho / 2;

  const circuloBase = {
    position: 'absolute',
    width: tamanho,
    height: tamanho,
    borderRadius: metade,
    borderWidth: espessura,
    borderColor: 'transparent',
    borderTopColor: COR.progresso,
    borderRightColor: COR.progresso,
  };

  const giroDireita = Math.min(p, 0.5) * 360 - 135;
  const giroEsquerda = Math.max(p, 0.5) * 360 - 135;

  return (
    <View style={{ width: tamanho, height: tamanho, alignItems: 'center', justifyContent: 'center' }}>
      {/* trilho */}
      <View
        style={{
          position: 'absolute',
          width: tamanho,
          height: tamanho,
          borderRadius: metade,
          borderWidth: espessura,
          borderColor: COR.trilho,
        }}
      />
      {p > 0 && (
        <>
          {/* metade direita */}
          <View style={{ position: 'absolute', left: metade, width: metade, height: tamanho, overflow: 'hidden' }}>
            <View style={[circuloBase, { left: -metade, transform: [{ rotate: `${giroDireita}deg` }] }]} />
          </View>
          {/* metade esquerda */}
          <View style={{ position: 'absolute', left: 0, width: metade, height: tamanho, overflow: 'hidden' }}>
            <View style={[circuloBase, { left: 0, transform: [{ rotate: `${giroEsquerda}deg` }] }]} />
          </View>
        </>
      )}
      {children}
    </View>
  );
}

// ---------- Tela ----------
export default function Medicamentos({ navigation }) {
  const insets = useSafeAreaInsets();
  // A lista vem do contexto: é a mesma da tela Início.
  const { medicamentos, total, tomados, proximo, carregando, erro, recarregar, marcarTomado } =
    useMedicamentos();

  const hoje = new Date();
  const dataTexto = `HOJE · ${hoje.getDate()} DE ${MESES[hoje.getMonth()]}`;

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView contentContainerStyle={estilos.conteudo} showsVerticalScrollIndicator={false}>
        {/* Cabeçalho */}
        <View style={estilos.cabecalho}>
          <View style={{ flex: 1 }}>
            <Pressable
              onPress={voltar}
              style={estilos.botaoCircular}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Ionicons name="chevron-back" size={22} color={COR.texto} />
            </Pressable>
            <Text style={estilos.data}>{dataTexto}</Text>
            <Text style={estilos.titulo}>Meus{'\n'}medicamentos</Text>
          </View>

          <Pressable
            onPress={() => {
              // TODO: abrir tela de cadastro de medicamento
            }}
            style={[estilos.botaoCircular, estilos.botaoAdicionar]}
            accessibilityRole="button"
            accessibilityLabel="Adicionar medicamento"
          >
            <Ionicons name="add" size={26} color={COR.branco} />
          </Pressable>
        </View>

        {/* Carregando / erro / vazio / lista */}
        {carregando ? (
          <ActivityIndicator size="large" color={COR.marinho} style={{ marginTop: 24 }} />
        ) : erro ? (
          <View style={estilos.aviso}>
            <Text style={estilos.avisoTitulo}>Não foi possível carregar</Text>
            <Text style={estilos.avisoTexto}>{erro}</Text>
            <Pressable onPress={recarregar} style={estilos.botaoTentar} accessibilityRole="button">
              <Text style={estilos.textoTentar}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : total === 0 ? (
          <View style={estilos.aviso}>
            <Text style={estilos.avisoTitulo}>Nenhum medicamento cadastrado</Text>
            <Text style={estilos.avisoTexto}>Quando houver remédios para hoje, eles aparecem aqui.</Text>
          </View>
        ) : (
          <>
            {/* Resumo */}
            <View style={estilos.resumo}>
              <AnelProgresso progresso={total ? tomados / total : 0}>
                <Text style={estilos.resumoFracao}>
                  {tomados}/{total}
                </Text>
              </AnelProgresso>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={estilos.resumoTitulo}>
                  {tomados} de {total} tomados
                </Text>
                <Text style={estilos.resumoSub}>
                  {proximo ? `Próximo: ${proximo.nome} às ${proximo.hora}` : 'Tudo certo por hoje!'}
                </Text>
              </View>
            </View>

            {/* Lista */}
            {medicamentos.map((med) => {
              const ehProximo = proximo && proximo.id === med.id;
              return (
                <View
                  key={med.id}
                  style={[
                    estilos.cartao,
                    med.tomado && estilos.cartaoTomado,
                    ehProximo && estilos.cartaoProximo,
                  ]}
                >
                  <Text style={estilos.hora}>{med.hora}</Text>

                  <View style={{ flex: 1 }}>
                    <Text style={estilos.nome}>{med.nome}</Text>
                    <Text style={estilos.dose}>{med.dose}</Text>
                  </View>

                  {med.tomado ? (
                    <View style={[estilos.botaoAcao, estilos.botaoTomado]}>
                      <Ionicons name="checkmark" size={16} color={COR.marinho} />
                      <Text style={estilos.textoTomado}>Tomado</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => marcarTomado(med.id)}
                      style={[estilos.botaoAcao, ehProximo ? estilos.botaoTomei : estilos.botaoTomeiContorno]}
                      accessibilityRole="button"
                      accessibilityLabel={`Marcar ${med.nome} como tomado`}
                    >
                      <Text style={[estilos.textoTomei, !ehProximo && { color: COR.marinho }]}>Tomei</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}