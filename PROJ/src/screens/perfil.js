import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAlturaBarra } from '../components/BarraInferior';
import { useAuth } from '../contexts/AuthContext';
import { useMedicamentosOpcional } from '../contexts/medicamentosContext';
import { api } from '../services/api';
import { estilos, COR, TONS } from '../styles/perfilStyles';

// Linhas da lista. "destino" = tela para abrir; sem destino, mostra "em breve".
// soUsuario: só aparece para o idoso (essas telas não existem no lado do familiar)
const LINHAS = [
  { id: 'ficha', texto: 'Minha ficha médica', icone: 'heart-outline', tom: 'rosa', destino: 'FichaMedica', soUsuario: true },
  { id: 'contatos', texto: 'Meus contatos de apoio', icone: 'people-outline', tom: 'lilas', destino: 'Contatos', soUsuario: true },
  { id: 'config', texto: 'Configurações', icone: 'options-outline', tom: 'azul', destino: null },
  { id: 'familia', texto: 'Família e privacidade', icone: 'help-circle-outline', tom: 'amarelo', destino: null },
];

// Transforma o "perfil" do banco em texto para o chip
function nomeDoPerfil(perfil) {
  const p = String(perfil ?? '').toLowerCase();
  if (p === 'familia') return 'Familiar';
  if (p === 'usuario' || p === 'idoso') return 'Idoso';
  return '';
}

export default function Perfil({ navigation }) {
  const alturaBarra = useAlturaBarra();
  const { usuario, sair } = useAuth();
  // O familiar usa esta tela na aba "Conta", onde não existe a lista de remédios (fica undefined)
  const totalDoses = useMedicamentosOpcional()?.total;

  // ---- Dados do cadastro/login (banco de dados) ----
  // Começa com o usuário que entrou no app e, toda vez que o Perfil abre,
  // pergunta ao servidor (GET /me) para mostrar a versão mais nova do banco.
  const [dados, setDados] = useState(usuario);
  useEffect(() => setDados(usuario), [usuario]);
  useFocusEffect(
    useCallback(() => {
      api.buscarUsuarioLogado().then((r) => {
        if (r.ok && r.usuario) setDados(r.usuario);
      });
    }, [])
  );

  const nome = (dados?.nome ?? '').trim();
  const sobrenome = (dados?.sobrenome ?? '').trim();
  // Se o "nome" já vier completo, não repete o sobrenome
  const nomeCompleto = nome.includes(' ') || !sobrenome ? nome : `${nome} ${sobrenome}`;
  const letra = (nome[0] ?? '?').toUpperCase();
  const contato = dados?.telefone || dados?.email || '';
  const perfilTexto = nomeDoPerfil(dados?.perfil);

  const abrir = (linha) => {
    if (linha.destino) navigation.navigate(linha.destino);
    else Alert.alert('Em breve', `"${linha.texto}" ainda está sendo desenvolvida.`);
  };

  const confirmarSaida = () => {
    Alert.alert('Sair da conta?', 'Você precisará entrar de novo para usar o aplicativo.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => sair() },
    ]);
  };

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <Text style={estilos.rotulo}>MINHA CONTA</Text>
        <Text style={estilos.titulo}>Perfil</Text>

        {/* Cartão com os dados do usuário */}
        <View style={estilos.cartaoPerfil}>
          <View style={estilos.avatar}>
            <Text style={estilos.avatarLetra}>{letra}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nome}>{nomeCompleto || 'Seu nome'}</Text>
            {!!contato && <Text style={estilos.telefone}>{contato}</Text>}
            <View style={estilos.chips}>
              {!!perfilTexto && (
                <View style={estilos.chip}>
                  <Text style={estilos.chipTexto}>{perfilTexto}</Text>
                </View>
              )}
              {typeof totalDoses === 'number' && (
                <View style={estilos.chip}>
                  <Text style={estilos.chipTexto}>
                    {totalDoses} {totalDoses === 1 ? 'dose hoje' : 'doses hoje'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Lista */}
        {LINHAS.filter((l) => !l.soUsuario || dados?.perfil !== 'familia').map((linha) => {
          const tom = TONS[linha.tom];
          return (
            <Pressable
              key={linha.id}
              onPress={() => abrir(linha)}
              style={({ pressed }) => [estilos.linha, pressed && estilos.linhaPressionada]}
              accessibilityRole="button"
              accessibilityLabel={linha.texto}
            >
              <View style={[estilos.circuloIcone, { backgroundColor: tom.fundo }]}>
                <Ionicons name={linha.icone} size={22} color={tom.icone} />
              </View>
              <Text style={estilos.linhaTexto}>{linha.texto}</Text>
              <Ionicons name="chevron-forward" size={20} color={COR.marinho} />
            </Pressable>
          );
        })}

        {/* Sair */}
        <Pressable
          onPress={confirmarSaida}
          style={({ pressed }) => [estilos.botaoSair, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
        >
          <Text style={estilos.textoSair}>Sair da conta</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
