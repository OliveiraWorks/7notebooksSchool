export type MathSubject =
  | 'Geometria Espacial'
  | 'Probabilidade'
  | 'Estatística';

export type DifficultyLevel =
  | 'Muito Fácil'
  | 'Fácil'
  | 'Fácil-Intermediário'
  | 'Intermediário Baixo'
  | 'Intermediário'
  | 'Corrompida';

export type AnswerKind = 'number' | 'probability';

export interface BarChartDatum {
  label: string;
  value: number;
}

export interface FrequencyRow {
  label: string;
  value: number;
  weight: number;
}

export interface MathQuestion {
  id: string;
  notebookNumber: number;
  questionIndex: number; // 1, 2, or 3
  subject: MathSubject;
  difficulty: DifficultyLevel;
  prompt: string;
  answerKind: AnswerKind;
  expectedNumeric: number | null; // null only when corrupted
  tolerance: number;
  unit?: string;
  answerFormatHint: string;
  acceptedDisplay: string;
  explanation: string;
  isCorrupted: boolean;
  barChart?: {
    title: string;
    yUnit: string;
    data: BarChartDatum[];
  };
  frequencyTable?: {
    title: string;
    col1: string;
    col2: string;
    rows: FrequencyRow[];
  };
}

export interface NotebookCurriculum {
  notebookNumber: number;
  title: string;
  coverColor: string;
  accentColor: string;
  floor: 1 | 2;
  roomId: string;
  roomLabel: string;
  questions: [MathQuestion, MathQuestion, MathQuestion];
}

export const CURRICULUM_NOTEBOOKS: NotebookCurriculum[] = [
  {
    notebookNumber: 1,
    title: 'Caderno 1 — Fundamentos',
    coverColor: '#1f7a4c',
    accentColor: '#a7f3d0',
    floor: 1,
    roomId: 'f1-room-1',
    roomLabel: 'Sala 1 (1º Andar)',
    questions: [
      {
        id: 'n1-q1',
        notebookNumber: 1,
        questionIndex: 1,
        subject: 'Geometria Espacial',
        difficulty: 'Muito Fácil',
        prompt:
          'Um cubo de madeira possui aresta de 4 cm. Qual é o volume desse cubo em cm³?',
        answerKind: 'number',
        expectedNumeric: 64,
        tolerance: 0.01,
        unit: 'cm³',
        answerFormatHint: 'Digite apenas o número ou com a unidade (ex: 64 ou 64 cm³).',
        acceptedDisplay: '64 cm³',
        explanation:
          'O volume do cubo é a³ = 4 × 4 × 4 = 64 cm³.',
        isCorrupted: false,
      },
      {
        id: 'n1-q2',
        notebookNumber: 1,
        questionIndex: 2,
        subject: 'Probabilidade',
        difficulty: 'Muito Fácil',
        prompt:
          'Ao lançar uma moeda honesta uma única vez (espaço amostral: cara ou coroa), qual é a probabilidade de sair cara?',
        answerKind: 'probability',
        expectedNumeric: 0.5,
        tolerance: 0.005,
        answerFormatHint: 'Aceita fração, decimal ou porcentagem (ex: 1/2, 0,5 ou 50%).',
        acceptedDisplay: '1/2 (0,5 ou 50%)',
        explanation:
          'Há 1 resultado favorável (cara) entre 2 igualmente prováveis: 1/2 = 0,5 = 50%.',
        isCorrupted: false,
      },
      {
        id: 'n1-q3',
        notebookNumber: 1,
        questionIndex: 3,
        subject: 'Estatística',
        difficulty: 'Muito Fácil',
        prompt:
          'As notas de um estudante em três provas foram 6, 8 e 10. Qual é a média aritmética dessas notas?',
        answerKind: 'number',
        expectedNumeric: 8,
        tolerance: 0.01,
        answerFormatHint: 'Digite um número (ex: 8).',
        acceptedDisplay: '8',
        explanation:
          'Somamos as três notas (6 + 8 + 10 = 24) e dividimos por 3: 24 ÷ 3 = 8.',
        isCorrupted: false,
      },
    ],
  },
  {
    notebookNumber: 2,
    title: 'Caderno 2 — Aplicações Diretas',
    coverColor: '#2563eb',
    accentColor: '#bfdbfe',
    floor: 1,
    roomId: 'f1-room-3',
    roomLabel: 'Sala 3 (1º Andar)',
    questions: [
      {
        id: 'n2-q1',
        notebookNumber: 2,
        questionIndex: 1,
        subject: 'Probabilidade',
        difficulty: 'Fácil',
        prompt:
          'Ao lançar um dado comum de 6 faces (numeradas de 1 a 6), qual é a probabilidade de sair um número par (2, 4 ou 6)?',
        answerKind: 'probability',
        expectedNumeric: 0.5,
        tolerance: 0.005,
        answerFormatHint: 'Aceita fração, decimal ou porcentagem (ex: 3/6, 1/2, 0,5 ou 50%).',
        acceptedDisplay: '3/6 = 1/2 (50%)',
        explanation:
          'São 3 faces pares (2, 4, 6) em 6 possíveis: 3/6 = 1/2 = 0,5 = 50%.',
        isCorrupted: false,
      },
      {
        id: 'n2-q2',
        notebookNumber: 2,
        questionIndex: 2,
        subject: 'Estatística',
        difficulty: 'Fácil',
        prompt:
          'As idades de 5 estudantes de uma turma, já ordenadas, são: 14, 15, 15, 16 e 17 anos. Qual é a moda desse conjunto?',
        answerKind: 'number',
        expectedNumeric: 15,
        tolerance: 0.01,
        unit: 'anos',
        answerFormatHint: 'Digite o valor que mais aparece (ex: 15).',
        acceptedDisplay: '15',
        explanation:
          'A moda é o valor mais frequente no conjunto. O número 15 aparece duas vezes.',
        isCorrupted: false,
      },
      {
        id: 'n2-q3',
        notebookNumber: 2,
        questionIndex: 3,
        subject: 'Geometria Espacial',
        difficulty: 'Corrompida',
        prompt:
          'C@lcule o v0lume d# um pr!sma █████ de aresta ??? ÷ 0 e altur@ ▓▒░ cm antes que o c0elho azul te enc0ntre!',
        answerKind: 'number',
        expectedNumeric: null,
        tolerance: 0,
        answerFormatHint: 'ERRO DE LEITURA — DIGITE QUALQUER VALOR PARA CONTINUAR',
        acceptedDisplay: 'IMPOSSÍVEL',
        explanation: 'Esta questão está corrompida! O professor ouviu seu erro.',
        isCorrupted: true,
      },
    ],
  },
  {
    notebookNumber: 3,
    title: 'Caderno 3 — Medidas e Ordem',
    coverColor: '#b45309',
    accentColor: '#fde68a',
    floor: 1,
    roomId: 'f1-room-5',
    roomLabel: 'Sala 5 (1º Andar)',
    questions: [
      {
        id: 'n3-q1',
        notebookNumber: 3,
        questionIndex: 1,
        subject: 'Geometria Espacial',
        difficulty: 'Fácil',
        prompt:
          'Uma caixa em formato de prisma retangular (paralelepípedo) tem 5 cm de comprimento, 3 cm de largura e 4 cm de altura. Qual é o volume dessa caixa em cm³?',
        answerKind: 'number',
        expectedNumeric: 60,
        tolerance: 0.01,
        unit: 'cm³',
        answerFormatHint: 'Digite o volume em cm³ (ex: 60 ou 60 cm³).',
        acceptedDisplay: '60 cm³',
        explanation:
          'Multiplicamos as três dimensões: 5 × 3 × 4 = 60 cm³.',
        isCorrupted: false,
      },
      {
        id: 'n3-q2',
        notebookNumber: 3,
        questionIndex: 2,
        subject: 'Estatística',
        difficulty: 'Fácil',
        prompt:
          'Os tempos (em minutos) que cinco estudantes levaram para chegar à escola, já em ordem crescente, foram: 10, 12, 18, 25 e 30. Qual é a mediana desses tempos?',
        answerKind: 'number',
        expectedNumeric: 18,
        tolerance: 0.01,
        unit: 'min',
        answerFormatHint: 'Digite o valor central em minutos (ex: 18).',
        acceptedDisplay: '18 min',
        explanation:
          'Como há 5 valores ordenados, a mediana é o 3º valor (termo central): 18.',
        isCorrupted: false,
      },
      {
        id: 'n3-q3',
        notebookNumber: 3,
        questionIndex: 3,
        subject: 'Probabilidade',
        difficulty: 'Corrompida',
        prompt:
          'Um dado de -∞ faces r0la no c0rredor █████ enquanto ██/0 portas trancam. Qual a pr0b@bilidade de você conseguir c0rrer?',
        answerKind: 'probability',
        expectedNumeric: null,
        tolerance: 0,
        answerFormatHint: 'ERRO DE LEITURA — QUESTÃO CORROMPIDA',
        acceptedDisplay: 'IMPOSSÍVEL',
        explanation: 'Questão corrompida! A velocidade do professor aumentou.',
        isCorrupted: true,
      },
    ],
  },
  {
    notebookNumber: 4,
    title: 'Caderno 4 — Cenários Práticos',
    coverColor: '#7c3aed',
    accentColor: '#ddd6fe',
    floor: 1,
    roomId: 'f1-room-6',
    roomLabel: 'Sala 6 (1º Andar)',
    questions: [
      {
        id: 'n4-q1',
        notebookNumber: 4,
        questionIndex: 1,
        subject: 'Geometria Espacial',
        difficulty: 'Fácil-Intermediário',
        prompt:
          'Um reservatório cúbico tem aresta medindo 3 m. Qual é a área total da superfície desse cubo em m²? (Lembre: um cubo tem 6 faces quadradas iguais)',
        answerKind: 'number',
        expectedNumeric: 54,
        tolerance: 0.01,
        unit: 'm²',
        answerFormatHint: 'Digite a área total em m² (ex: 54 ou 54 m²).',
        acceptedDisplay: '54 m²',
        explanation:
          'Cada face tem área 3 × 3 = 9 m². Como são 6 faces: 6 × 9 = 54 m².',
        isCorrupted: false,
      },
      {
        id: 'n4-q2',
        notebookNumber: 4,
        questionIndex: 2,
        subject: 'Probabilidade',
        difficulty: 'Fácil-Intermediário',
        prompt:
          'Uma urna contém 10 bolas idênticas ao toque: 3 são azuis e 7 são verdes. Ao sortear uma bola ao acaso, qual é a probabilidade de ela ser azul?',
        answerKind: 'probability',
        expectedNumeric: 0.3,
        tolerance: 0.005,
        answerFormatHint: 'Aceita fração, decimal ou porcentagem (ex: 3/10, 0,3 ou 30%).',
        acceptedDisplay: '3/10 (0,3 ou 30%)',
        explanation:
          'Há 3 bolas azuis em um total de 10 bolas: 3/10 = 0,3 = 30%.',
        isCorrupted: false,
      },
      {
        id: 'n4-q3',
        notebookNumber: 4,
        questionIndex: 3,
        subject: 'Estatística',
        difficulty: 'Corrompida',
        prompt:
          'Analise a t@bela [DADOS CORROMPIDOS ▓▓▓] e determine a médi@ dos ████ alunos que ficaram de castigo para sempre!',
        answerKind: 'number',
        expectedNumeric: null,
        tolerance: 0,
        answerFormatHint: 'ERRO DE LEITURA — QUESTÃO CORROMPIDA',
        acceptedDisplay: 'IMPOSSÍVEL',
        explanation: 'Questão corrompida! O professor está ainda mais irritado.',
        isCorrupted: true,
        barChart: {
          title: 'Faltas na Sala ████',
          yUnit: '???',
          data: [
            { label: '??', value: 99 },
            { label: '██', value: 12 },
            { label: 'ER', value: 84 },
            { label: '00', value: 47 },
          ],
        },
      },
    ],
  },
  {
    notebookNumber: 5,
    title: 'Caderno 5 — Dois Passos (2º Andar)',
    coverColor: '#0f766e',
    accentColor: '#99f6e4',
    floor: 2,
    roomId: 'f2-room-2',
    roomLabel: 'Sala 2 (2º Andar)',
    questions: [
      {
        id: 'n5-q1',
        notebookNumber: 5,
        questionIndex: 1,
        subject: 'Estatística',
        difficulty: 'Intermediário Baixo',
        prompt:
          'O gráfico de barras abaixo mostra quantos livros foram emprestados na biblioteca em 4 dias. Qual é a amplitude (diferença entre o maior e o menor valor) desses dados?',
        answerKind: 'number',
        expectedNumeric: 8,
        tolerance: 0.01,
        unit: 'livros',
        answerFormatHint: 'Digite a diferença (maior valor − menor valor).',
        acceptedDisplay: '8',
        explanation:
          'O maior valor é 16 (Qui) e o menor é 8 (Seg). Amplitude = 16 − 8 = 8.',
        isCorrupted: false,
        barChart: {
          title: 'Livros Emprestados na Semana',
          yUnit: 'livros',
          data: [
            { label: 'Seg', value: 8 },
            { label: 'Ter', value: 14 },
            { label: 'Qua', value: 10 },
            { label: 'Qui', value: 16 },
          ],
        },
      },
      {
        id: 'n5-q2',
        notebookNumber: 5,
        questionIndex: 2,
        subject: 'Probabilidade',
        difficulty: 'Intermediário Baixo',
        prompt:
          'A previsão indica que a probabilidade de chover hoje é de 20%. Usando o evento complementar, qual é a probabilidade de NÃO chover hoje?',
        answerKind: 'probability',
        expectedNumeric: 0.8,
        tolerance: 0.005,
        answerFormatHint: 'Use porcentagem, decimal ou fração (ex: 80%, 0,8 ou 4/5).',
        acceptedDisplay: '80% (0,8 ou 4/5)',
        explanation:
          'No evento complementar, subtraímos de 100%: 100% − 20% = 80% (ou 0,8).',
        isCorrupted: false,
      },
      {
        id: 'n5-q3',
        notebookNumber: 5,
        questionIndex: 3,
        subject: 'Geometria Espacial',
        difficulty: 'Corrompida',
        prompt:
          'Calcule a áre@ de uma esfer@ de rai0 r = √(-777) usando π = 3,1415926█████ enquanto os passos sobem a escada!',
        answerKind: 'number',
        expectedNumeric: null,
        tolerance: 0,
        answerFormatHint: 'ERRO DE LEITURA — QUESTÃO CORROMPIDA',
        acceptedDisplay: 'IMPOSSÍVEL',
        explanation: 'Questão corrompida! Ele está subindo rápido.',
        isCorrupted: true,
      },
    ],
  },
  {
    notebookNumber: 6,
    title: 'Caderno 6 — Cilindros e Pesos',
    coverColor: '#c2410c',
    accentColor: '#fed7aa',
    floor: 2,
    roomId: 'f2-room-4',
    roomLabel: 'Sala 4 (2º Andar)',
    questions: [
      {
        id: 'n6-q1',
        notebookNumber: 6,
        questionIndex: 1,
        subject: 'Geometria Espacial',
        difficulty: 'Intermediário Baixo',
        prompt:
          'Um cilindro reto possui raio da base igual a 2 cm e altura igual a 10 cm. Usando π = 3,14, qual é o volume desse cilindro em cm³? (Fórmula: V = π × r² × h)',
        answerKind: 'number',
        expectedNumeric: 125.6,
        tolerance: 0.05,
        unit: 'cm³',
        answerFormatHint: 'Use vírgula decimal brasileira (ex: 125,6 ou 125,6 cm³).',
        acceptedDisplay: '125,6 cm³',
        explanation:
          'V = 3,14 × 2² × 10 = 3,14 × 4 × 10 = 125,6 cm³.',
        isCorrupted: false,
      },
      {
        id: 'n6-q2',
        notebookNumber: 6,
        questionIndex: 2,
        subject: 'Estatística',
        difficulty: 'Intermediário Baixo',
        prompt:
          'A tabela de frequências abaixo mostra as notas obtidas por um aluno e seus respectivos pesos. Qual é a média ponderada final?',
        answerKind: 'number',
        expectedNumeric: 8,
        tolerance: 0.01,
        answerFormatHint: 'Digite a média ponderada (ex: 8).',
        acceptedDisplay: '8',
        explanation:
          'Soma ponderada: (6×1 + 8×2 + 10×1) = 32. Soma dos pesos: 1 + 2 + 1 = 4. Média: 32 ÷ 4 = 8.',
        isCorrupted: false,
        frequencyTable: {
          title: 'Notas e Pesos do Bimestre',
          col1: 'Nota',
          col2: 'Peso',
          rows: [
            { label: 'Atividade 1', value: 6, weight: 1 },
            { label: 'Prova', value: 8, weight: 2 },
            { label: 'Trabalho', value: 10, weight: 1 },
          ],
        },
      },
      {
        id: 'n6-q3',
        notebookNumber: 6,
        questionIndex: 3,
        subject: 'Probabilidade',
        difficulty: 'Corrompida',
        prompt:
          'Em um bar@lho de █████ cartas rasgad@s, qual é a pr0b@bilidade de tirar o C0elho Azul na sala sem saíd@?',
        answerKind: 'probability',
        expectedNumeric: null,
        tolerance: 0,
        answerFormatHint: 'ERRO DE LEITURA — QUESTÃO CORROMPIDA',
        acceptedDisplay: 'IMPOSSÍVEL',
        explanation: 'Questão corrompida! Falta apenas mais um caderno.',
        isCorrupted: true,
      },
    ],
  },
  {
    notebookNumber: 7,
    title: 'Caderno 7 — Desafio Final',
    coverColor: '#991b1b',
    accentColor: '#fecaca',
    floor: 2,
    roomId: 'f2-room-6',
    roomLabel: 'Sala 6 (2º Andar)',
    questions: [
      {
        id: 'n7-q1',
        notebookNumber: 7,
        questionIndex: 1,
        subject: 'Geometria Espacial',
        difficulty: 'Intermediário',
        prompt:
          'Uma pirâmide reta de base quadrada tem lado da base igual a 6 cm e altura igual a 5 cm. Qual é o volume dessa pirâmide em cm³? (Fórmula: V = (Área da base × altura) ÷ 3)',
        answerKind: 'number',
        expectedNumeric: 60,
        tolerance: 0.01,
        unit: 'cm³',
        answerFormatHint: 'Digite o volume em cm³ (ex: 60 ou 60 cm³).',
        acceptedDisplay: '60 cm³',
        explanation:
          'Área da base = 6 × 6 = 36 cm². Volume = (36 × 5) ÷ 3 = 180 ÷ 3 = 60 cm³.',
        isCorrupted: false,
      },
      {
        id: 'n7-q2',
        notebookNumber: 7,
        questionIndex: 2,
        subject: 'Probabilidade',
        difficulty: 'Intermediário',
        prompt:
          'Em um baralho simples com 20 cartas numeradas de 1 a 20, você sorteia uma carta ao acaso. Qual é a probabilidade de sair um múltiplo de 4 (4, 8, 12, 16 ou 20)?',
        answerKind: 'probability',
        expectedNumeric: 0.25,
        tolerance: 0.005,
        answerFormatHint: 'Aceita fração, decimal ou porcentagem (ex: 5/20, 1/4, 0,25 ou 25%).',
        acceptedDisplay: '5/20 = 1/4 (0,25 ou 25%)',
        explanation:
          'Há 5 múltiplos de 4 entre 20 cartas: 5/20 = 1/4 = 0,25 = 25%.',
        isCorrupted: false,
      },
      {
        id: 'n7-q3',
        notebookNumber: 7,
        questionIndex: 3,
        subject: 'Estatística',
        difficulty: 'Corrompida',
        prompt:
          'CORR@! A median@ de [█, -∞, 777, ▓▒░, 0/0] quebrou a escola inteira! Desça para o 1º andar e ache a SAÍDA!',
        answerKind: 'number',
        expectedNumeric: null,
        tolerance: 0,
        answerFormatHint: 'ÚLTIMO CADERNO — DIGITE QUALQUER COISA E FUJA!',
        acceptedDisplay: 'IMPOSSÍVEL',
        explanation: 'Todos os 7 cadernos foram coletados! As portas de saída no 1º andar abriram!',
        isCorrupted: true,
      },
    ],
  },
];
