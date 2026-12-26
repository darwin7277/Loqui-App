import type { Board, Lesson } from './types';

export type DemoLine = { text: string; translation: string; board?: Board };
export type DemoLesson = Lesson & { lines: DemoLine[]; closing: DemoLine };

/** Placeholder lessons, to exercise every board type without a backend. */
export const DEMO_LESSONS: DemoLesson[] = [
  {
    id: 'daily',
    type: 'MEMORY_MODE',
    title: 'Parler de sa journée',
    goal: 'La leçon du jour',
    lines: [
      {
        text: 'Hi! Good to see you. Let’s talk about your day. Repeat after me: I just got home.',
        translation: 'Salut ! Contente de te voir. Parlons de ta journée. Répète : je viens de rentrer.',
        board: {
          boardType: 'repeat',
          suggestions: ['I just got home.'],
          translations: ['Je viens de rentrer.'],
        },
      },
      {
        text: 'Nice. Now you. What did you do today?',
        translation: 'Bien. À toi. Qu’est-ce que tu as fait aujourd’hui ?',
        board: {
          boardType: 'answer',
          suggestions: ['Today, I went to the market.'],
          translations: ['Aujourd’hui, je suis allé ___.'],
          boardTexts: ['Today, I went to ___.'],
        },
      },
      {
        text: 'Good! Last one. How do you say: j’ai hâte d’être à demain?',
        translation: 'Bien ! Une dernière. Comment dis-tu : j’ai hâte d’être à demain ?',
        board: {
          boardType: 'quiz',
          suggestions: ['I’m looking forward to tomorrow.'],
          translations: ['J’ai hâte d’être à demain.'],
          boardTexts: ['I’m [[looking forward to]] tomorrow.'],
        },
      },
    ],
    closing: { text: 'Great work today. See you tomorrow!', translation: 'Beau travail. À demain !' },
  },
  {
    id: 'polite',
    type: 'WHITEBOARD',
    title: 'Demander poliment',
    goal: 'Choisir la bonne formule',
    lines: [
      {
        text: 'You need help with your suitcase. Which one would you say?',
        translation: 'Tu as besoin d’aide avec ta valise. Que dirais-tu ?',
        board: {
          boardType: 'choose',
          suggestions: ['Could you help me?', 'Help me!', 'I want help.'],
          translations: ['Pourriez-vous m’aider ?', 'Aidez-moi !', 'Je veux de l’aide.'],
        },
      },
      {
        text: 'Now ask someone to hold the door for you.',
        translation: 'Maintenant, demande à quelqu’un de te tenir la porte.',
        board: {
          boardType: 'repeat',
          suggestions: ['Would you mind holding the door for me, please?'],
          translations: ['Est-ce que ça vous dérangerait de me tenir la porte, s’il vous plaît ?'],
        },
      },
    ],
    closing: {
      text: 'That was polite and clear. You can finish the lesson whenever you like.',
      translation: 'C’était poli et clair. Tu peux terminer la leçon quand tu veux.',
    },
  },
  {
    id: 'cafe',
    type: 'CLASSIC_ROLEPLAY',
    title: 'Au café à Londres',
    goal: 'Tu commandes, je suis au comptoir',
    lines: [
      {
        text: 'Hello there! What can I get you?',
        translation: 'Bonjour ! Qu’est-ce que je vous sers ?',
        board: {
          boardType: null,
          suggestions: ['Can I have a flat white, please?', 'What do you recommend?'],
          translations: ['Je peux avoir un flat white, s’il vous plaît ?', 'Qu’est-ce que vous me conseillez ?'],
        },
      },
      {
        text: 'Sure. Is that to have here or to take away?',
        translation: 'Bien sûr. Sur place ou à emporter ?',
        board: {
          boardType: null,
          suggestions: ['To take away, please.', 'I’ll have it here.'],
          translations: ['À emporter, s’il vous plaît.', 'Je le prends sur place.'],
        },
      },
    ],
    closing: { text: 'Here you go. Have a lovely day!', translation: 'Et voilà. Bonne journée !' },
  },
];
