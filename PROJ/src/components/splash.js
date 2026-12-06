// Abertura do app: toca o assets/splash.mp4 por cima de tudo, toda vez que o app abre.
// Enquanto isso o app já carrega por trás (confere o login, busca os remédios...).
// Tocar na tela pula a abertura: numa emergência ninguém pode ficar esperando o vídeo.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';

const VIDEO = require('../../assets/splash.mp4');
const TEMPO_MAXIMO_MS = 7000; // o vídeo tem quase 5 s; se ele travar, o app abre mesmo assim
const SUMIR_MS = 300;

export default function Splash() {
  const [visivel, setVisivel] = useState(true);
  // Componente separado: quando ele sai da tela, o vídeo é descarregado da memória
  return visivel ? <VideoAbertura aoTerminar={() => setVisivel(false)} /> : null;
}

function VideoAbertura({ aoTerminar }) {
  const opacidade = useRef(new Animated.Value(1)).current;
  const terminando = useRef(false); // o fim do vídeo e o toque podem acontecer juntos

  const player = useVideoPlayer(VIDEO, (p) => {
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers'; // não pausa a música que estiver tocando no celular
    p.play();
  });

  const terminar = useCallback(() => {
    if (terminando.current) return;
    terminando.current = true;
    Animated.timing(opacidade, { toValue: 0, duration: SUMIR_MS, useNativeDriver: true }).start(aoTerminar);
  }, [opacidade, aoTerminar]);

  useEventListener(player, 'playToEnd', terminar);
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') terminar();
  });

  // Segurança: nunca deixa a pessoa presa na abertura.
  // (a ref guarda a versão mais nova do terminar, para o relógio não recomeçar)
  const terminarAtual = useRef(terminar);
  terminarAtual.current = terminar;
  useEffect(() => {
    const relogio = setTimeout(() => terminarAtual.current(), TEMPO_MAXIMO_MS);
    return () => clearTimeout(relogio);
  }, []);

  return (
    <Animated.View style={[estilos.tela, { opacity: opacidade }]}>
      <StatusBar style="light" />
      {/* textureView: no Android, é o tipo que aceita o efeito de sumir aos poucos */}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
        pointerEvents="none"
      />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={terminar}
        accessibilityRole="button"
        accessibilityLabel="Amparo está abrindo. Toque para pular."
      />
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  tela: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    elevation: 10, // Android: fica acima da barra de vidro
    backgroundColor: '#162950', // a mesma cor das bordas do vídeo
  },
});
