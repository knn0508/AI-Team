import type { MasteryBand } from '@eduquest/shared';

export interface TopicMasteryPreview {
  topicCode: string;
  titleAz: string;
  attemptsCount: number;
  masteryPercent: number;
  band: MasteryBand;
}

export interface MissionPreview {
  id: string;
  titleAz: string;
  cadenceAz: string;
  progress: number;
  target: number;
  xpReward: number;
  coinsReward: number;
}

export interface TeacherClassPreview {
  id: string;
  name: string;
  gradeLevel: number;
  studentCount: number;
  permanentCode: string;
  isJoinLocked: boolean;
  weakTopicAz: string;
}

export interface LiveRoomPreview {
  id: string;
  titleAz: string;
  className: string;
  gameModeAz: string;
  roomPin: string;
  status: 'lobby' | 'active' | 'completed';
  connectedPlayers: number;
  bossRoundEnabled: boolean;
}

export const STUDENT_MASTERY_MOCK: TopicMasteryPreview[] = [
  {
    topicCode: 'AZ-MATH-G6-U2-T1',
    titleAz: 'Adi kəsrlərin müqayisəsi və ixtisarı',
    attemptsCount: 14,
    masteryPercent: 86,
    band: 'proficient',
  },
  {
    topicCode: 'AZ-MATH-G6-U2-T3',
    titleAz: 'Müxtəlif məxrəcli kəsrlərin toplanması',
    attemptsCount: 9,
    masteryPercent: 46,
    band: 'needs_support',
  },
  {
    topicCode: 'AZ-MATH-G6-U3-T2',
    titleAz: 'Nisbət və tənasüb məsələləri',
    attemptsCount: 7,
    masteryPercent: 64,
    band: 'developing',
  },
  {
    topicCode: 'AZ-MATH-G6-U4-T1',
    titleAz: 'Faiz və ədədin faizinin tapılması',
    attemptsCount: 3,
    masteryPercent: 33,
    band: 'insufficient_data',
  },
];

export const STUDENT_MISSIONS_MOCK: MissionPreview[] = [
  {
    id: 'm1',
    titleAz: '5 kəsr sualını ardıcıl düzgün həll et',
    cadenceAz: 'Günlük tapşırıq',
    progress: 3,
    target: 5,
    xpReward: 40,
    coinsReward: 15,
  },
  {
    id: 'm2',
    titleAz: 'Boss raundunda 2 səhv sualı təmizlə',
    cadenceAz: 'Təkrar missiyası',
    progress: 1,
    target: 2,
    xpReward: 60,
    coinsReward: 25,
  },
  {
    id: 'm3',
    titleAz: 'Canlı sinif oyununda iştirak et',
    cadenceAz: 'Həftəlik tapşırıq',
    progress: 1,
    target: 1,
    xpReward: 50,
    coinsReward: 20,
  },
];

export const INITIAL_TEACHER_CLASSES: TeacherClassPreview[] = [
  {
    id: 'cls-6a',
    name: '6A Riyaziyyat',
    gradeLevel: 6,
    studentCount: 26,
    permanentCode: 'RYZ-6A92',
    isJoinLocked: false,
    weakTopicAz: 'Müxtəlif məxrəcli kəsrlərin toplanması',
  },
  {
    id: 'cls-7b',
    name: '7B Riyaziyyat',
    gradeLevel: 7,
    studentCount: 24,
    permanentCode: 'RYZ-7B41',
    isJoinLocked: true,
    weakTopicAz: 'Xətti tənliklər sistemi',
  },
];

export const INITIAL_TEACHER_ROOMS: LiveRoomPreview[] = [
  {
    id: 'rm-1',
    titleAz: '6A — Adi Kəsrlər Təkrarı',
    className: '6A Riyaziyyat',
    gameModeAz: 'Qala Müdafiəsi',
    roomPin: '482910',
    status: 'lobby',
    connectedPlayers: 19,
    bossRoundEnabled: true,
  },
  {
    id: 'rm-2',
    titleAz: '7B — Çoxhədlilər Sürətli Yoxlama',
    className: '7B Riyaziyyat',
    gameModeAz: 'Qala Müdafiəsi',
    roomPin: '739104',
    status: 'completed',
    connectedPlayers: 24,
    bossRoundEnabled: true,
  },
];
