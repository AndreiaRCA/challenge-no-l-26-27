import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';

type RoleId = '5D' | '3L' | '34';
type GroupId = 'Avants' | 'Trois-quarts';
type AvatarId = 'rugby' | 'santa' | 'reindeer' | 'elf' | 'unicorn';
type EquipmentMode = 'avec' | 'sans';

interface WorkoutBlock {
  heading: string;
  lines: string[];
}

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  roleId: RoleId;
  poste: string;
  group: GroupId;
  avatarId: AvatarId;
  points: number;
  trainingMinutes: number;
  completedIds: string[];
  streakCount: number;
  streakBonusAwarded?: boolean;
  updatedAt?: string;
}

interface SessionItem {
  id: string;
  badgeDate: string;
  pointsLabel: string;
  points: number;
  deadlineText: string;
  title: string;
  subtitle: string;
  consigneLabel: string;
  consigneByRole: Record<RoleId, string>;
  consigneRightHint: string;
  blocks: WorkoutBlock[];
  blocksByEquipment?: Record<EquipmentMode, WorkoutBlock[]>;
  subtitleByEquipment?: Record<EquipmentMode, string>;
  consigneByEquipment?: Record<EquipmentMode, Record<RoleId, string>>;
  defaultSeconds: number;
  mapLabel: string;
  mapSubLabel: string;
  mapPos: { x: number; y: number };
  kind: 'session' | 'gift' | 'extra';
  category: 'course' | 'fullbody' | 'noel' | 'extra';
  alwaysUnlocked?: boolean;
}

interface Submission {
  id: string;
  playerId: string;
  sessionId?: string;
  playerName: string;
  avatarId: AvatarId;
  poste: string;
  sessionTitle: string;
  points: number;
  status: 'pending' | 'approved' | 'rejected';
  photoUrl?: string;
  createdAt?: string;
}

interface SessionWallPost {
  id: string;
  playerId: string;
  playerName: string;
  avatarId: AvatarId;
  poste: string;
  caption: string;
  photoUrl: string;
  hearts: number;
  likedByMe?: boolean;
  createdAt: string;
}

interface GiftUnlockState {
  'c1-noel': boolean;
  'c2-nouvel-an': boolean;
}

const STORAGE_KEY = 'rca_xv_noel_1900_v33';
const MY_PROFILE_ID_KEY = 'rca_xv_noel_my_profile_id_v1';
const ONBOARDING_DONE_KEY = 'rca_xv_noel_onboarding_done_v1';
const LIKED_POSTS_KEY = 'rca_xv_noel_liked_posts_v1';
const COACH_CODE = '0719*';
const DEFAULT_LOGO_URL = encodeURI('/logo noel.png');
const DEFAULT_FIELD_URL = encodeURI('/terrain noel.jpeg');
const DEFAULT_GIFTS_UNLOCKED: GiftUnlockState = {
  'c1-noel': false,
  'c2-nouvel-an': false,
};

const AVATARS: { id: AvatarId; label: string; emoji: string }[] = [
  { id: 'rugby', label: 'Ballon RCA', emoji: '🏉' },
  { id: 'santa', label: 'Père Noël', emoji: '🎅' },
  { id: 'reindeer', label: 'Renne', emoji: '🦌' },
  { id: 'elf', label: 'Lutin', emoji: '🧝' },
  { id: 'unicorn', label: 'Licorne', emoji: '🦄' },
];

const ROLES: { id: RoleId; label: string; short: string; group: GroupId }[] = [
  { id: '5D', label: '5 de Devant', short: '5 de Devant', group: 'Avants' },
  { id: '3L', label: '3ème Ligne', short: '3ème Ligne', group: 'Avants' },
  { id: '34', label: 'Trois-Quarts', short: 'Trois-Quarts', group: 'Trois-quarts' },
];

const INITIAL_SESSIONS: SessionItem[] = [
  {
    id: 's1-fb',
    badgeDate: 'Semaine 1 • Full Body N°1',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Photo requise + validation prépa',
    title: 'Séance 1 : Musculation Full Body N°1',
    subtitle: 'W.UP • EMOM 24’ • For Time (Avec ou Sans matériel)',
    consigneLabel: 'CONSIGNE POSTE',
    consigneByRole: {
      '5D': 'Focus stabilité, gainage & appuis (5D)',
      '3L': 'Rythme soutenu & transitions propres (3ème Ligne)',
      '34': 'Vitesse d’exécution & dynamisme (Trois-Quarts)',
    },
    consigneByEquipment: {
      avec: {
        '5D': 'Farmer walk 2x 35kg • Squat @RIR 3 • Stabilité (5D)',
        '3L': 'EMOM 24’ + For Time (7 / 5 / 3 combos) (3ème Ligne)',
        '34': 'Explosivité & vitesse d’exécution sur combos (Trois-Quarts)',
      },
      sans: {
        '5D': 'Gainage & poussée contrôlée sans matériel (5D)',
        '3L': '0’–40’ tranches de 5’ • Rythme constant (3ème Ligne)',
        '34': 'Dynamisme & propreté sans matériel (Trois-Quarts)',
      },
    },
    subtitleByEquipment: {
      avec: 'W.UP (3 tours) • EMOM 24’ • For Time',
      sans: 'Sans matériel • Blocs de 5’ (0’ à 40’)',
    },
    consigneRightHint: 'Full Body N°1',
    blocks: [
      {
        heading: 'W.UP - 3 TOURS',
        lines: [
          "→ 2 x marche de l'ours carré 5m",
          '→ Goblet squat (10/20/30)',
          '→ Tractions australiennes (10/15/20)',
          '→ Step up (10/20/30)',
        ],
      },
      {
        heading: "EMOM 24'",
        lines: [
          '→ 3 fentes sur place alternés avt/arrière',
          '→ 10 Développé militaire barre',
          '→ 40" Dead bug',
          '→ Bike (2 x 10" / 10")',
          '→ Farmer walk 40" (2 x 35kg)',
          '→ 40" Max Burpee',
        ],
      },
      {
        heading: 'FOR TIME (1 COMBO = 2 TIRAGE BUSTE PENCHÉ / 1 ARRACHÉ HALTÈRES)',
        lines: [
          '→ 7 combos + 42 cal Row',
          '→ 5 combos + 30 Kcal',
          '→ 3 combos + 18 Kcal',
        ],
      },
    ],
    blocksByEquipment: {
      avec: [
        {
          heading: 'W.UP - 3 TOURS',
          lines: [
            "→ 2 x marche de l'ours carré 5m",
            '→ Goblet squat (10/20/30)',
            '→ Tractions australiennes (10/15/20)',
            '→ Step up (10/20/30)',
          ],
        },
        {
          heading: "EMOM 24'",
          lines: [
            '→ 3 fentes sur place alternés avt/arrière',
            '→ 10 Développé militaire barre',
            '→ 40" Dead bug',
            '→ Bike (2 x 10" / 10")',
            '→ Farmer walk 40" (2 x 35kg)',
            '→ 40" Max Burpee',
          ],
        },
        {
          heading: 'FOR TIME (1 COMBO = 2 TIRAGE BUSTE PENCHÉ / 1 ARRACHÉ HALTÈRES)',
          lines: [
            '→ 7 combos + 42 cal Row',
            '→ 5 combos + 30 Kcal',
            '→ 3 combos + 18 Kcal',
          ],
        },
      ],
      sans: [
        {
          heading: "SANS MATÉRIEL • 0' – 20' (PAR TRANCHES DE 5')",
          lines: [
            "→ 0'-5' : 10 Oiseau bouteilles d'eau + Single leg deadlift",
            '→ 5\'-10\' : 20" Burpees + 6/côté pompes ouverture',
            '→ 10\'-15\' : 5 sauts sur chaise + 30" planche',
            "→ 15'-20' : 5 Pompes sautées + 10 Développé militaire bouteilles d'eau",
          ],
        },
        {
          heading: "SANS MATÉRIEL • 20' – 40'",
          lines: [
            '→ 20\'-25\' : 15->0 Tractions australiennes + Squats sautés',
            '→ 25\'-30\' : 2 Dips (x2 à chaque nouveau tour) + Fentes marchées',
            '→ 35\'-40\' : 30" Sit up + 30" Russian twist',
          ],
        },
      ],
    },
    defaultSeconds: 40 * 60,
    mapLabel: 'Full Body N°1',
    mapSubLabel: 'Avec / Sans matériel',
    mapPos: { x: 18, y: 90 },
    kind: 'session',
    category: 'fullbody',
    alwaysUnlocked: true,
  },
  {
    id: 's2-course1',
    badgeDate: 'Semaine 1 • Course N°1',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Photo requise + validation prépa',
    title: 'Séance 2 : Course N°1 (Semaine 1)',
    subtitle: 'Endurance & Course continue',
    consigneLabel: 'DISTANCE À FAIRE',
    consigneByRole: {
      '5D': 'AVANT : 6 KM',
      '3L': '3ÈME LIGNE : 6,5 KM',
      '34': '3/4 : 7 KM for time',
    },
    consigneRightHint: 'Semaine 1 • Course N°1',
    blocks: [
      {
        heading: 'COURSE N°1 (SEMAINE 1)',
        lines: [
          '→ AVANT : 6 KM',
          '→ 3ÈME LIGNE : 6,5 KM',
          '→ 3/4 : 7 KM for time',
        ],
      },
    ],
    defaultSeconds: 45 * 60,
    mapLabel: 'Course N°1 (S1)',
    mapSubLabel: '6 KM • 6,5 KM • 7 KM',
    mapPos: { x: 82, y: 90 },
    kind: 'session',
    category: 'course',
    alwaysUnlocked: true,
  },
  {
    id: 's3-fb-mat1',
    badgeDate: 'Semaine 1 • Full Body N°2',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Débloqué après validation Full Body N°1',
    title: 'Séance 3 : Musculation Full Body N°2',
    subtitle: 'Avec ou Sans matériel',
    consigneLabel: 'CONSIGNE POSTE',
    consigneByRole: {
      '5D': 'Stabilité & gainage (5D)',
      '3L': 'Volume & régularité (3ème Ligne)',
      '34': 'Explosivité & vitesse (Trois-Quarts)',
    },
    consigneByEquipment: {
      avec: {
        '5D': '4 x Squat @RIR 3 -> 4/J Single leg haltères • Pull up 10,9,8 (5D)',
        '3L': 'EMOM 24’ + R:1’30 + 3’ UB dynamique + R:1’30 + EMOM 10’ (3ème Ligne)',
        '34': '4x épaulé -> 5 Burpee overbar • Box jump 1-10 (Trois-Quarts)',
      },
      sans: {
        '5D': 'Dips chaise + gainage militaire • Stabilité (5D)',
        '3L': '24’ E2MOM + FOR TIME HAUT (3ème Ligne)',
        '34': 'Pompes ouverture + burpees • Dynamisme (Trois-Quarts)',
      },
    },
    subtitleByEquipment: {
      avec: 'Rameur/Gainage/Devil Burpee • EMOM 24’ • 3’ UB • EMOM 10’',
      sans: 'Sans matériel • 24’ E2MOM + FOR TIME HAUT',
    },
    consigneRightHint: 'Full Body N°2',
    blocks: [
      {
        heading: 'DÉBUT DE SÉANCE',
        lines: [
          '→ 30" rameur max cal',
          '→ 30" gainage au choix',
          '→ 6-8 Devil Burpee',
        ],
      },
      {
        heading: "EMOM 24'",
        lines: [
          '→ 4 x Squat @RIR 3 -> 4/J Single leg haltères',
          '→ 4x épaulé -> 5 Burpee overbar',
          '→ 4x Tirage gorille alterné -> 8x KB swing',
          '→ Passes ou manip balle rugby 30"',
        ],
      },
      {
        heading: "3' UB DYNAMIQUE & EMOM 10' (10->1)",
        lines: [
          "→ R: 1'30 / 3' UB dynamique / R: 1'30",
          "→ EMOM 10' (10->1) : Pull up 10, 9, 8 • 1-10 Box jump",
        ],
      },
    ],
    blocksByEquipment: {
      avec: [
        {
          heading: 'DÉBUT DE SÉANCE',
          lines: [
            '→ 30" rameur max cal',
            '→ 30" gainage au choix',
            '→ 6-8 Devil Burpee',
          ],
        },
        {
          heading: "EMOM 24'",
          lines: [
            '→ 4 x Squat @RIR 3 -> 4/J Single leg haltères',
            '→ 4x épaulé -> 5 Burpee overbar',
            '→ 4x Tirage gorille alterné -> 8x KB swing',
            '→ Passes ou manip balle rugby 30"',
          ],
        },
        {
          heading: "3' UB DYNAMIQUE & EMOM 10' (10->1)",
          lines: [
            "→ R: 1'30 / 3' UB dynamique / R: 1'30",
            "→ EMOM 10' (10->1) : Pull up 10, 9, 8 • 1-10 Box jump",
          ],
        },
      ],
      sans: [
        {
          heading: "24' E2MOM (SANS MATÉRIEL • ÉCHAUFFEMENT : MOBILITÉ AU CHOIX)",
          lines: [
            '→ 1. 15 pompes + 15 pompes australiennes table',
            '→ 2. 45" Crunchs + 45" planche',
            '→ 3. 15 Dips chaise + 15 pompes piquées',
          ],
        },
        {
          heading: 'FOR TIME HAUT (SANS MATÉRIEL)',
          lines: [
            '→ 50 pompes diamants',
            '→ 40 burpees',
            '→ 30 Pompes ouverture',
            "→ 30 biceps curl bouteille d'eau (1L)",
          ],
        },
      ],
    },
    defaultSeconds: 45 * 60,
    mapLabel: 'Full Body N°2',
    mapSubLabel: 'Avec / Sans matériel',
    mapPos: { x: 23, y: 74 },
    kind: 'session',
    category: 'fullbody',
  },
  {
    id: 'extra-muscu',
    badgeDate: 'Bonus • Semaine 1',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Disponible à tout moment',
    title: 'Séance EXTRA Course N°2 (Semaine 1)',
    subtitle: '5’ gammes • 3x 4’ (20"/20") • 2x 3’ (10"/10")',
    consigneLabel: 'FORMAT SÉANCE',
    consigneByRole: {
      '5D': "5' gammes • 3x 4' (20\" course / 20\" footing, R:2') • 2x 3' (10\"/10\", R:1'30)",
      '3L': "5' gammes • 3x 4' (20\" course / 20\" footing, R:2') • 2x 3' (10\"/10\", R:1'30)",
      '34': "5' gammes • 3x 4' (20\" course / 20\" footing, R:2') • 2x 3' (10\"/10\", R:1'30)",
    },
    consigneRightHint: 'EXTRA Semaine 1',
    blocks: [
      {
        heading: 'EXTRA : COURSE N°2 (SEMAINE 1)',
        lines: [
          "→ 5' échauffement gammes",
          '→ 3x 4\' - 20" course - 20" footing (2\' récup entre chaque bloc)',
          '→ 2x 3\' - 10"/10" ; 1\'30 récup',
        ],
      },
    ],
    defaultSeconds: 30 * 60,
    mapLabel: 'EXTRA Course N°2',
    mapSubLabel: 'Semaine 1 • Bonus',
    mapPos: { x: 77, y: 74 },
    kind: 'extra',
    category: 'extra',
    alwaysUnlocked: true,
  },
  {
    id: 'c1-noel',
    badgeDate: '25 Décembre • Cadeau Noël',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Ouvert par le préparateur physique',
    title: 'Cadeau de Noël',
    subtitle: 'Défi spécial Noël',
    consigneLabel: 'CONSIGNE POSTE',
    consigneByRole: {
      '5D': 'J’espère que vous profitez bien avec votre famille. Prenez-vous en photo et insérez dedans.',
      '3L': 'J’espère que vous profitez bien avec votre famille. Prenez-vous en photo et insérez dedans.',
      '34': 'J’espère que vous profitez bien avec votre famille. Prenez-vous en photo et insérez dedans.',
    },
    consigneRightHint: 'Cadeau Noël',
    blocks: [
      {
        heading: 'CADEAU DE NOËL',
        lines: [
          'J’espère que vous profitez bien avec votre famille. Prenez-vous en photo et insérez dedans.',
        ],
      },
    ],
    defaultSeconds: 0,
    mapLabel: 'Cadeau de Noël',
    mapSubLabel: '25 Décembre',
    mapPos: { x: 28, y: 58 },
    kind: 'gift',
    category: 'noel',
  },
  {
    id: 's4-inter-long',
    badgeDate: 'Semaine 2 • Course N°1',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Débloqué après validation Course N°1 (S1)',
    title: 'Séance 4 : Course N°1 (Semaine 2)',
    subtitle: '5’ gammes • 3 x 6’ - 30"/30" • Récup 3’ 100% VMA',
    consigneLabel: 'DISTANCE À FAIRE',
    consigneByRole: {
      '5D': '5D : 62m navette (3 x 6\' - 30"/30", R:3\' 100% VMA)',
      '3L': '3ème Ligne : 62,5m navette (3 x 6\' - 30"/30", R:3\' 100% VMA)',
      '34': '3/4 : 64,5m navette (3 x 6\' - 30"/30", R:3\' 100% VMA)',
    },
    consigneRightHint: 'Semaine 2 • 30"/30"',
    blocks: [
      {
        heading: 'COURSE N°1 (SEMAINE 2)',
        lines: [
          "→ 5' échauffement gammes",
          '→ 3 x 6\' - 30"/30" ; récup 3\' 100% VMA (avec des changements de direction)',
          '→ Distances : 5D → 62m navette | 3ème Ligne → 62,5m navette | 3/4 → 64,5m navette',
        ],
      },
    ],
    defaultSeconds: 35 * 60,
    mapLabel: 'Course N°1 (S2)',
    mapSubLabel: '30"/30" • Navettes',
    mapPos: { x: 72, y: 58 },
    kind: 'session',
    category: 'course',
  },
  {
    id: 'extra-course2',
    badgeDate: 'Bonus • Trêve Hivernale',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Disponible à tout moment',
    title: 'Séance EXTRA Sprints & Navettes',
    subtitle: 'Navettes 15"/15" + Sprints 100%',
    consigneLabel: 'DISTANCE À FAIRE',
    consigneByRole: {
      '5D': '5D : 62m navette + Sprints 20m (3 x 3 reps 100%, R:1\'15)',
      '3L': '3ème Ligne : 62,5m navette + Sprints 30m (3 x 3 reps 100%, R:1\'15)',
      '34': '3/4 : 64,5m navette + Sprints 30m (3 x 3 reps 100%, R:1\'15)',
    },
    consigneRightHint: 'Bonus +50 PTS',
    blocks: [
      {
        heading: 'SPRINTS & NAVETTES BONUS',
        lines: [
          '→ Sprints 20 m avants / 30m les autres',
          "→ 3 x 3 répétitions 100% ; 1'15 entre chaque sprint",
        ],
      },
    ],
    defaultSeconds: 30 * 60,
    mapLabel: 'EXTRA Sprints',
    mapSubLabel: 'Bonus Vitesse',
    mapPos: { x: 34, y: 42 },
    kind: 'extra',
    category: 'extra',
    alwaysUnlocked: true,
  },
  {
    id: 's5-fb-mat2',
    badgeDate: 'Semaine 2 • Full Body N°3',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Débloqué après validation Full Body N°2',
    title: 'Séance 5 : Musculation Full Body N°3',
    subtitle: 'Avec ou Sans matériel',
    consigneLabel: 'CONSIGNE POSTE',
    consigneByRole: {
      '5D': 'Gainage & appuis solides (5D)',
      '3L': 'Intensité & endurance musculaire (3ème Ligne)',
      '34': 'Dynamisme & relances (Trois-Quarts)',
    },
    consigneByEquipment: {
      avec: {
        '5D': '6/J x Pistol Squat + Relevée bassin 1 jambe • Gainage (5D)',
        '3L': 'Circuit abdos 6’ + E2MOM 24’ (R:2’) + EMOM 10’ (3ème Ligne)',
        '34': '10 Burpees + Fentes latérales • Step up & Pompes (Trois-Quarts)',
      },
      sans: {
        '5D': 'Dips + gainage militaire + marche de l’ours (5D)',
        '3L': '3 tours (6/8/10 reps) + FOR TIME BAS (3ème Ligne)',
        '34': 'Hand release push up + burpees + fentes révérence (Trois-Quarts)',
      },
    },
    subtitleByEquipment: {
      avec: "Circuit abdos 6' (3 tours) • E2MOM 24' (R:2') • EMOM 10'",
      sans: 'Sans matériel • 3 tours (6/8/10 reps) + FOR TIME BAS',
    },
    consigneRightHint: 'Full Body N°3',
    blocks: [
      {
        heading: "CIRCUIT ABDOS 6' (3 TOURS)",
        lines: [
          '→ 30" gainage militaire',
          '→ 30" parachutiste',
          '→ 30" obliques',
          '→ 30" obliques',
        ],
      },
      {
        heading: "E2MOM 24' (R: 2')",
        lines: [
          '→ 6/J x Pistol Squat + 6/J Relevée de bassin 1 jambe',
          '→ 10 Burpees + 6/J Fentes latérales',
          '→ 45" Dips chaise + 8/côté Bird dog',
        ],
      },
      {
        heading: "EMOM 10'",
        lines: [
          '→ Step Up : 4/4/2 ; 6/4/2/2 ; 4/4/2',
          '→ + Pompes : 2/4/6 ; 2/4/6/8 ; 6/6/max',
        ],
      },
    ],
    blocksByEquipment: {
      avec: [
        {
          heading: "CIRCUIT ABDOS 6' (3 TOURS)",
          lines: [
            '→ 30" gainage militaire',
            '→ 30" parachutiste',
            '→ 30" obliques',
            '→ 30" obliques',
          ],
        },
        {
          heading: "E2MOM 24' (R: 2')",
          lines: [
            '→ 6/J x Pistol Squat + 6/J Relevée de bassin 1 jambe',
            '→ 10 Burpees + 6/J Fentes latérales',
            '→ 45" Dips chaise + 8/côté Bird dog',
          ],
        },
        {
          heading: "EMOM 10'",
          lines: [
            '→ Step Up : 4/4/2 ; 6/4/2/2 ; 4/4/2',
            '→ + Pompes : 2/4/6 ; 2/4/6/8 ; 6/6/max',
          ],
        },
      ],
      sans: [
        {
          heading: 'SANS MATÉRIEL • 3 TOURS (6/8/10 REPS POUR CHAQUE EXO)',
          lines: [
            '→ 1. Dips',
            '→ 2. 15 pompes australiennes table',
            '→ 3. 30" Gainage militaire',
            '→ 4. Hand release push up',
            "→ 5. Marche de l'ours",
          ],
        },
        {
          heading: 'FOR TIME BAS (SANS MATÉRIEL)',
          lines: [
            '→ 50 squats poids du corps',
            '→ 50 relevée de bassin',
            '→ 50 burpees',
            '→ 25 fentes révérence',
          ],
        },
      ],
    },
    defaultSeconds: 50 * 60,
    mapLabel: 'Full Body N°3',
    mapSubLabel: 'Avec / Sans matériel',
    mapPos: { x: 66, y: 42 },
    kind: 'session',
    category: 'fullbody',
  },
  {
    id: 'c2-nouvel-an',
    badgeDate: '31 Décembre • Nouvel An',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Ouvert par le préparateur physique',
    title: 'Cadeau Nouvel An',
    subtitle: 'Défi spécial Nouvel An',
    consigneLabel: 'CONSIGNE POSTE',
    consigneByRole: {
      '5D': 'Prenez-vous en photo pour le Nouvel An et insérez dedans.',
      '3L': 'Prenez-vous en photo pour le Nouvel An et insérez dedans.',
      '34': 'Prenez-vous en photo pour le Nouvel An et insérez dedans.',
    },
    consigneRightHint: 'Cadeau Nouvel An',
    blocks: [
      {
        heading: 'CADEAU NOUVEL AN',
        lines: ['Prenez-vous en photo pour le Nouvel An et insérez dedans.'],
      },
    ],
    defaultSeconds: 0,
    mapLabel: 'Cadeau Nouvel An',
    mapSubLabel: '31 Décembre',
    mapPos: { x: 40, y: 27 },
    kind: 'gift',
    category: 'noel',
  },
  {
    id: 's6-reprise',
    badgeDate: 'Semaine 2 • Course N°2',
    pointsLabel: '+50 PTS',
    points: 50,
    deadlineText: 'Débloqué après validation Course N°1 (S2)',
    title: 'Séance 6 : Course N°2 & Sprints (Semaine 2)',
    subtitle: '2x 3’ - 15"/15" à 90% VMA • R:3 min + Sprints 100%',
    consigneLabel: 'DISTANCE À FAIRE',
    consigneByRole: {
      '5D': '5D : 62m navette • Sprints 20m (3 x 3 reps 100%, R:1\'15)',
      '3L': '3ème Ligne : 62,5m navette • Sprints 30m (3 x 3 reps 100%, R:1\'15)',
      '34': '3/4 : 64,5m navette • Sprints 30m (3 x 3 reps 100%, R:1\'15)',
    },
    consigneRightHint: 'Semaine 2 • Course N°2',
    blocks: [
      {
        heading: 'COURSE N°2 (SEMAINE 2)',
        lines: [
          "→ 5' échauffement gammes",
          '→ 2x 3\' - 15"/15" 2 - 90% VMA ; 3 min récup',
          '→ Distances : 5D → 62m | 3ème Ligne → 62,5m | 3/4 → 64,5m',
        ],
      },
      {
        heading: 'SPRINTS FINALE',
        lines: [
          '→ Sprints 20 m avants / 30m les autres',
          "→ 3 x 3 répétitions 100% ; 1'15 entre chaque sprint",
        ],
      },
    ],
    defaultSeconds: 40 * 60,
    mapLabel: 'Course N°2 (S2)',
    mapSubLabel: '15"/15" • Sprints',
    mapPos: { x: 60, y: 14 },
    kind: 'session',
    category: 'course',
  },
];

const INITIAL_PLAYERS: Player[] = [
  {
    id: 'p1',
    firstName: 'Maxime',
    lastName: 'L.',
    name: 'Maxime L.',
    roleId: '3L',
    poste: '3ème Ligne',
    group: 'Avants',
    avatarId: 'rugby',
    points: 0,
    trainingMinutes: 0,
    completedIds: [],
    streakCount: 0,
    streakBonusAwarded: false,
  },
  {
    id: 'p2',
    firstName: 'Lucas',
    lastName: 'D.',
    name: 'Lucas D.',
    roleId: '34',
    poste: 'Trois-Quarts',
    group: 'Trois-quarts',
    avatarId: 'santa',
    points: 0,
    trainingMinutes: 0,
    completedIds: [],
    streakCount: 0,
    streakBonusAwarded: false,
  },
  {
    id: 'p3',
    firstName: 'Antoine',
    lastName: 'B.',
    name: 'Antoine B.',
    roleId: '5D',
    poste: '5 de Devant',
    group: 'Avants',
    avatarId: 'reindeer',
    points: 0,
    trainingMinutes: 0,
    completedIds: [],
    streakCount: 0,
    streakBonusAwarded: false,
  },
  {
    id: 'p4',
    firstName: 'Théo',
    lastName: 'M.',
    name: 'Théo M.',
    roleId: '34',
    poste: 'Trois-Quarts',
    group: 'Trois-quarts',
    avatarId: 'elf',
    points: 0,
    trainingMinutes: 0,
    completedIds: [],
    streakCount: 0,
    streakBonusAwarded: false,
  },
  {
    id: 'p5',
    firstName: 'Paul',
    lastName: 'R.',
    name: 'Paul R.',
    roleId: '3L',
    poste: '3ème Ligne',
    group: 'Avants',
    avatarId: 'unicorn',
    points: 0,
    trainingMinutes: 0,
    completedIds: [],
    streakCount: 0,
    streakBonusAwarded: false,
  },
];

const INITIAL_SUBMISSIONS: Submission[] = [];
const INITIAL_WALL_POSTS: SessionWallPost[] = [];

function normalizeSessionWithProgram(item: any): SessionItem {
  const base = INITIAL_SESSIONS.find((s) => s.id === item?.id);
  if (!base) return item;
  return {
    ...base,
    ...item,
    badgeDate: base.badgeDate,
    points: base.points,
    pointsLabel: base.pointsLabel,
    mapLabel: base.mapLabel,
    mapSubLabel: base.mapSubLabel,
    mapPos: base.mapPos,
    kind: base.kind,
    category: base.category,
    alwaysUnlocked: base.alwaysUnlocked,
    blocksByEquipment: item.blocksByEquipment || base.blocksByEquipment,
    subtitleByEquipment: item.subtitleByEquipment || base.subtitleByEquipment,
    consigneByEquipment: item.consigneByEquipment || base.consigneByEquipment,
  };
}

function inferSessionIdFromTitle(
  sessionTitle: string,
  allSessions: SessionItem[]
): string | undefined {
  const match = allSessions.find((s) => s.title === sessionTitle);
  return match?.id;
}

function playerToRow(p: Player) {
  return {
    id: p.id,
    first_name: p.firstName,
    last_name: p.lastName,
    name: p.name,
    role_id: p.roleId,
    poste: p.poste,
    group: p.group,
    avatar_id: p.avatarId,
    points: p.points,
    training_minutes: p.trainingMinutes,
    completed_ids: p.completedIds,
    streak_count: p.streakCount,
    streak_bonus_awarded: Boolean(p.streakBonusAwarded),
    updated_at: p.updatedAt || new Date().toISOString(),
  };
}

function rowToPlayer(row: any): Player {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    name: row.name,
    roleId: row.role_id as RoleId,
    poste: row.poste,
    group: row.group as GroupId,
    avatarId: row.avatar_id as AvatarId,
    points: Number(row.points || 0),
    trainingMinutes: Number(row.training_minutes || 0),
    completedIds: Array.isArray(row.completed_ids) ? row.completed_ids : [],
    streakCount: Number(row.streak_count || 0),
    streakBonusAwarded: Boolean(row.streak_bonus_awarded),
    updatedAt: row.updated_at || undefined,
  };
}

function mergePlayersList(...lists: Player[][]): Player[] {
  const map = new Map<string, Player>();
  for (const list of lists) {
    for (const p of list || []) {
      if (!p?.id) continue;
      const existing = map.get(p.id);
      if (!existing) {
        map.set(p.id, p);
      } else {
        const existingTime = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
        const nextTime = p.updatedAt ? Date.parse(p.updatedAt) : 0;
        map.set(
          p.id,
          nextTime >= existingTime ? { ...existing, ...p } : { ...p, ...existing }
        );
      }
    }
  }
  return Array.from(map.values());
}

function submissionToRow(sub: Submission) {
  return {
    id: sub.id,
    player_id: sub.playerId,
    player_name: sub.playerName,
    avatar_id: sub.avatarId,
    poste: sub.poste,
    session_title: sub.sessionTitle,
    points: sub.points,
    status: sub.status,
    photo_url: sub.photoUrl || null,
    created_at: sub.createdAt || null,
  };
}

function rowToSubmission(
  row: any,
  allSessions: SessionItem[] = INITIAL_SESSIONS
): Submission {
  const sessionTitle = row.session_title;
  return {
    id: row.id,
    playerId: row.player_id,
    sessionId: inferSessionIdFromTitle(sessionTitle, allSessions),
    playerName: row.player_name,
    avatarId: row.avatar_id as AvatarId,
    poste: row.poste,
    sessionTitle,
    points: Number(row.points || 0),
    status: row.status as 'pending' | 'approved' | 'rejected',
    photoUrl: row.photo_url || undefined,
    createdAt: row.created_at || undefined,
  };
}

function wallPostToRow(post: SessionWallPost) {
  return {
    id: post.id,
    player_id: post.playerId,
    player_name: post.playerName,
    avatar_id: post.avatarId,
    poste: post.poste,
    caption: post.caption,
    photo_url: post.photoUrl,
    hearts: post.hearts,
    created_at: post.createdAt,
  };
}

function rowToWallPost(row: any, likedSet: Set<string>): SessionWallPost {
  return {
    id: row.id,
    playerId: row.player_id,
    playerName: row.player_name,
    avatarId: row.avatar_id as AvatarId,
    poste: row.poste,
    caption: row.caption,
    photoUrl: row.photo_url,
    hearts: Number(row.hearts || 0),
    likedByMe: likedSet.has(row.id),
    createdAt: row.created_at,
  };
}

interface PlayerBadge {
  id: string;
  label: string;
  emoji: string;
  meaning: string;
}

function getPlayerBadges(player: Player): PlayerBadge[] {
  const badges: PlayerBadge[] = [];
  const completedSet = new Set(player.completedIds);

  const hasExtra =
    completedSet.has('extra-muscu') ||
    completedSet.has('extra-course2') ||
    (player.points % 30 === 0 && player.points > 0);
  if (hasExtra) {
    badges.push({
      id: 'extra',
      label: 'Chasseur d’Extra',
      emoji: '🎯',
      meaning:
        'Débloqué en validant une séance Extra ou une activité physique supplémentaire (+30 PTS).',
    });
  }

  const hasNoel = completedSet.has('c1-noel') || completedSet.has('c2-nouvel-an');
  if (hasNoel) {
    badges.push({
      id: 'noel',
      label: 'Esprit de Noël',
      emoji: '🎄',
      meaning: 'Débloqué en participant au défi cadeau de Noël ou du Nouvel An.',
    });
  }

  const hasCourse =
    completedSet.has('s2-course1') ||
    completedSet.has('s4-inter-long') ||
    completedSet.has('s6-reprise');
  if (hasCourse) {
    badges.push({
      id: 'f1',
      label: 'Formule 1',
      emoji: '🏎️',
      meaning: 'Débloqué en validant une séance course / intermittent.',
    });
  }

  const hasFullBody =
    completedSet.has('s1-fb') ||
    completedSet.has('s3-fb-mat1') ||
    completedSet.has('s5-fb-mat2');
  if (hasFullBody) {
    badges.push({
      id: 'bucheron',
      label: 'Bûcheron',
      emoji: '🪓',
      meaning: 'Débloqué en validant une séance musculation full body.',
    });
  }

  if (player.completedIds.length >= 3) {
    badges.push({
      id: 'regulier',
      label: 'Régulier',
      emoji: '⏱️',
      meaning: 'Débloqué en validant au moins 3 étapes du parcours.',
    });
  }

  if (player.streakCount >= 3 || player.streakBonusAwarded) {
    badges.push({
      id: 'serie3',
      label: 'Série x3',
      emoji: '🔥',
      meaning: 'Débloqué avec 3 validations d’affilée (+30 PTS bonus).',
    });
  }

  return badges;
}

const formatChrono = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

function PodiumMarches({
  list,
  emptyText,
  onSelectBadge,
}: {
  list: Player[];
  emptyText: string;
  onSelectBadge: (badge: PlayerBadge, playerName: string) => void;
}) {
  if (list.length === 0) {
    return <p className="text-xs text-slate-500 py-4 text-center">{emptyText}</p>;
  }

  const first = list[0];
  const second = list[1];
  const third = list[2];

  const getEmoji = (id: AvatarId) => AVATARS.find((a) => a.id === id)?.emoji || '🏉';

  const renderBadgeChips = (p: Player) => {
    const badges = getPlayerBadges(p);
    if (badges.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center justify-center gap-1 my-1">
        {badges.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onSelectBadge(b, p.name)}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-amber-400/45 text-[9px] font-bold text-amber-200 leading-none transition cursor-pointer"
          >
            <span>{b.emoji}</span>
            <span className="hidden sm:inline">{b.label}</span>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-3 gap-2.5 items-end pt-3">
      <div className="flex flex-col items-center">
        {second ? (
          <>
            <span className="text-2xl mb-1">{getEmoji(second.avatarId)}</span>
            <p className="text-xs font-extrabold text-white truncate max-w-full">{second.name}</p>
            {renderBadgeChips(second)}
            <p className="text-[11px] font-bold text-slate-300 mb-1.5">{second.points} PTS</p>
          </>
        ) : (
          <div className="h-14" />
        )}
        <div className="w-full h-20 rounded-t-2xl bg-gradient-to-b from-slate-500/45 to-slate-800/85 border border-slate-400/40 flex flex-col items-center justify-center">
          <span className="text-lg">🥈</span>
          <span className="text-[11px] font-black text-slate-200">2e</span>
        </div>
      </div>

      <div className="flex flex-col items-center">
        <span className="text-base mb-0.5">👑</span>
        <span className="text-3xl mb-1">{getEmoji(first.avatarId)}</span>
        <p className="text-xs sm:text-sm font-black text-white truncate max-w-full">{first.name}</p>
        {renderBadgeChips(first)}
        <p className="text-xs font-black text-amber-400 mb-1.5">{first.points} PTS</p>
        <div className="w-full h-28 rounded-t-2xl bg-gradient-to-b from-amber-400/50 to-amber-600/25 border border-amber-400/75 flex flex-col items-center justify-center shadow-lg shadow-amber-950/40">
          <span className="text-2xl">🥇</span>
          <span className="text-xs font-black text-amber-300">1er</span>
        </div>
      </div>

      <div className="flex flex-col items-center">
        {third ? (
          <>
            <span className="text-2xl mb-1">{getEmoji(third.avatarId)}</span>
            <p className="text-xs font-extrabold text-white truncate max-w-full">{third.name}</p>
            {renderBadgeChips(third)}
            <p className="text-[11px] font-bold text-orange-200/90 mb-1.5">{third.points} PTS</p>
          </>
        ) : (
          <div className="h-14" />
        )}
        <div className="w-full h-16 rounded-t-2xl bg-gradient-to-b from-orange-600/45 to-orange-950/75 border border-orange-500/40 flex flex-col items-center justify-center">
          <span className="text-lg">🥉</span>
          <span className="text-[11px] font-black text-orange-200">3e</span>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'podiums' | 'coach'>('map');
  const [coachSectionTab, setCoachSectionTab] = useState<
    'validations' | 'profiles' | 'wall' | 'sessions'
  >('validations');
  const [selectedRole, setSelectedRole] = useState<RoleId>('3L');
  const [equipmentMode, setEquipmentMode] = useState<EquipmentMode>('avec');
  const [coachEditEquipment, setCoachEditEquipment] = useState<EquipmentMode>('avec');
  const [sessions, setSessions] = useState<SessionItem[]>(INITIAL_SESSIONS);
  const [editingSessionId, setEditingSessionId] = useState<string>(INITIAL_SESSIONS[0].id);
  const [giftsUnlocked, setGiftsUnlocked] = useState<GiftUnlockState>(DEFAULT_GIFTS_UNLOCKED);
  const [players, setPlayers] = useState<Player[]>(INITIAL_PLAYERS);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() => {
    try {
      const urlPlayer = new URLSearchParams(window.location.search).get('player');
      if (urlPlayer) return true;
      if (localStorage.getItem(ONBOARDING_DONE_KEY) === 'true') return true;
      if (localStorage.getItem(MY_PROFILE_ID_KEY)) return true;
    } catch {
      // Ignore
    }
    return false;
  });
  const [activePlayerId, setActivePlayerId] = useState<string>(() => {
    try {
      const urlPlayer = new URLSearchParams(window.location.search).get('player');
      if (urlPlayer) return urlPlayer;
      const savedId = localStorage.getItem(MY_PROFILE_ID_KEY);
      if (savedId) return savedId;
    } catch {
      // Ignore
    }
    return INITIAL_PLAYERS[0].id;
  });
  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [validationTab, setValidationTab] = useState<'pending' | 'validated'>('pending');
  const [wallPosts, setWallPosts] = useState<SessionWallPost[]>(INITIAL_WALL_POSTS);
  const [wallPage, setWallPage] = useState<number>(0);
  const [postDescription, setPostDescription] = useState<string>('');
  const [postPhotoUrl, setPostPhotoUrl] = useState<string | null>(null);
  const [openSessionId, setOpenSessionId] = useState<string | null>(null);
  const [proofPhotoUrl, setProofPhotoUrl] = useState<string | null>(null);
  const [extraModalOpen, setExtraModalOpen] = useState<boolean>(false);
  const [extraPhotoUrl, setExtraPhotoUrl] = useState<string | null>(null);
  const [joinModalOpen, setJoinModalOpen] = useState<boolean>(() => !hasCompletedOnboarding);
  const [joinFirstName, setJoinFirstName] = useState<string>('');
  const [joinLastName, setJoinLastName] = useState<string>('');
  const [joinRoleId, setJoinRoleId] = useState<RoleId>('3L');
  const [joinAvatarId, setJoinAvatarId] = useState<AvatarId>('rugby');
  const [secondsLeft, setSecondsLeft] = useState<number>(45 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [chronoMode, setChronoMode] = useState<'seance' | 'course'>('seance');
  const [coachUnlocked, setCoachUnlocked] = useState<boolean>(false);
  const [coachCode, setCoachCode] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [syncingSessions, setSyncingSessions] = useState<boolean>(false);
  const [badgeInfo, setBadgeInfo] = useState<{
    emoji: string;
    label: string;
    meaning: string;
    playerName: string;
  } | null>(null);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const getLikedPostsSet = (): Set<string> => {
    try {
      const raw = localStorage.getItem(LIKED_POSTS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return new Set(arr);
      }
    } catch {
      // Ignore
    }
    return new Set();
  };

  const saveLikedPostsSet = (set: Set<string>) => {
    try {
      localStorage.setItem(LIKED_POSTS_KEY, JSON.stringify(Array.from(set)));
    } catch {
      // Ignore
    }
  };

  const lockMyPlayerProfile = (playerId: string) => {
    setActivePlayerId(playerId);
    setHasCompletedOnboarding(true);
    try {
      localStorage.setItem(MY_PROFILE_ID_KEY, playerId);
      localStorage.setItem(ONBOARDING_DONE_KEY, 'true');
      const url = new URL(window.location.href);
      url.searchParams.set('player', playerId);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore
    }
  };

  const persistLocalSnapshot = (
    nextSessions: SessionItem[],
    nextGifts: GiftUnlockState,
    nextPlayers: Player[],
    myProfileId: string,
    nextSubmissions: Submission[],
    nextWallPosts: SessionWallPost[],
    onboardingDone = hasCompletedOnboarding
  ) => {
    try {
      if (onboardingDone) {
        localStorage.setItem(MY_PROFILE_ID_KEY, myProfileId);
        localStorage.setItem(ONBOARDING_DONE_KEY, 'true');
      }
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          sessions: nextSessions,
          giftsUnlocked: nextGifts,
          players: nextPlayers,
          myProfileId,
          onboardingDone,
          submissions: nextSubmissions,
          wallPosts: nextWallPosts,
        })
      );
    } catch {
      // Ignore
    }
  };

  const syncAllProgramToSupabase = async (
    sessionsList: SessionItem[] = INITIAL_SESSIONS,
    giftsState: GiftUnlockState = giftsUnlocked
  ) => {
    setSyncingSessions(true);
    try {
      const ordered = INITIAL_SESSIONS.map((base) => {
        const found = sessionsList.find((s) => s.id === base.id);
        return found ? normalizeSessionWithProgram(found) : base;
      });
      setSessions(ordered);
      persistLocalSnapshot(
        ordered,
        giftsState,
        players,
        activePlayerId,
        submissions,
        wallPosts,
        hasCompletedOnboarding
      );
      await supabase.from('sessions').upsert([
        ...ordered.map((s) => ({
          id: s.id,
          data: s,
          updated_at: new Date().toISOString(),
        })),
        {
          id: '__gift_unlocks__',
          data: giftsState,
          updated_at: new Date().toISOString(),
        },
      ]);
      setToast(
        '⚡ Programmation complète synchronisée avec Supabase et l’Espace Prépa !'
      );
    } finally {
      setSyncingSessions(false);
    }
  };

  const refreshSessionsFromSupabase = async () => {
    try {
      const { data, error } = await supabase.from('sessions').select('*');
      if (error || !data || data.length === 0) return null;

      const byId = new Map<string, SessionItem>(
        data
          .filter((r: any) => r.id !== '__gift_unlocks__')
          .map((r: any) => [r.id, normalizeSessionWithProgram(r.data)])
      );
      const orderedSessions = INITIAL_SESSIONS.map((s) => byId.get(s.id) || s);
      setSessions(orderedSessions);

      let nextGifts = giftsUnlocked;
      const giftMetaRow = data.find((r: any) => r.id === '__gift_unlocks__');
      if (giftMetaRow?.data) {
        nextGifts = {
          'c1-noel': Boolean(giftMetaRow.data['c1-noel']),
          'c2-nouvel-an': Boolean(giftMetaRow.data['c2-nouvel-an']),
        };
        setGiftsUnlocked(nextGifts);
      }

      persistLocalSnapshot(
        orderedSessions,
        nextGifts,
        players,
        activePlayerId,
        submissions,
        wallPosts,
        hasCompletedOnboarding
      );
      return orderedSessions;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    let active = true;

    const loadAllData = async () => {
      let lockedProfileId = INITIAL_PLAYERS[0].id;
      let hasExplicitUserProfile = false;
      let loadedSessions = INITIAL_SESSIONS;
      let loadedGifts = DEFAULT_GIFTS_UNLOCKED;
      let loadedPlayers = INITIAL_PLAYERS;
      let loadedSubs = INITIAL_SUBMISSIONS;
      let loadedWall = INITIAL_WALL_POSTS;

      try {
        const urlParams = new URLSearchParams(window.location.search);
        const queryPlayer = urlParams.get('player');
        const savedProfileId = localStorage.getItem(MY_PROFILE_ID_KEY);
        const savedOnboarding = localStorage.getItem(ONBOARDING_DONE_KEY) === 'true';

        if (queryPlayer) {
          lockedProfileId = queryPlayer;
          hasExplicitUserProfile = true;
        } else if (savedProfileId || savedOnboarding) {
          if (savedProfileId) lockedProfileId = savedProfileId;
          hasExplicitUserProfile = true;
        }

        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (!hasExplicitUserProfile && parsed.onboardingDone && parsed.myProfileId) {
            lockedProfileId = parsed.myProfileId;
            hasExplicitUserProfile = true;
          }
          if (Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
            const byId = new Map<string, SessionItem>(
              parsed.sessions.map((item: SessionItem) => [
                item.id,
                normalizeSessionWithProgram(item),
              ])
            );
            loadedSessions = INITIAL_SESSIONS.map((s) => byId.get(s.id) || s);
            setSessions(loadedSessions);
          }
          if (parsed.giftsUnlocked) {
            loadedGifts = {
              'c1-noel': Boolean(parsed.giftsUnlocked['c1-noel']),
              'c2-nouvel-an': Boolean(parsed.giftsUnlocked['c2-nouvel-an']),
            };
            setGiftsUnlocked(loadedGifts);
          }
          if (Array.isArray(parsed.players) && parsed.players.length > 0) {
            loadedPlayers = mergePlayersList(INITIAL_PLAYERS, parsed.players);
            setPlayers(loadedPlayers);
            if (hasExplicitUserProfile) {
              const foundLocal = loadedPlayers.find(
                (p: Player) => p.id === lockedProfileId
              );
              if (foundLocal) {
                lockMyPlayerProfile(foundLocal.id);
                setSelectedRole(foundLocal.roleId || '3L');
                setJoinModalOpen(false);
              }
            }
          }
          if (Array.isArray(parsed.submissions)) {
            loadedSubs = parsed.submissions;
            setSubmissions(parsed.submissions);
          }
          if (Array.isArray(parsed.wallPosts)) {
            loadedWall = parsed.wallPosts;
            setWallPosts(parsed.wallPosts);
          }
        }
      } catch {
        // Ignore
      }

      try {
        const [playersRes, sessionsRes, subsRes, wallRes] = await Promise.all([
          supabase.from('players').select('*'),
          supabase.from('sessions').select('*'),
          supabase.from('submissions').select('*').order('inserted_at', { ascending: false }),
          supabase.from('wall_posts').select('*').order('inserted_at', { ascending: false }),
        ]);

        if (!active) return;

        if (!playersRes.error && !sessionsRes.error && !subsRes.error && !wallRes.error) {
          setDbConnected(true);

          if (sessionsRes.data && sessionsRes.data.length > 0) {
            const byId = new Map<string, SessionItem>(
              sessionsRes.data
                .filter((r: any) => r.id !== '__gift_unlocks__')
                .map((r: any) => [r.id, normalizeSessionWithProgram(r.data)])
            );
            const orderedSessions = INITIAL_SESSIONS.map((s) => byId.get(s.id) || s);
            loadedSessions = orderedSessions;
            setSessions(orderedSessions);

            await supabase.from('sessions').upsert(
              orderedSessions.map((s) => ({
                id: s.id,
                data: s,
                updated_at: new Date().toISOString(),
              }))
            );

            const giftRow = sessionsRes.data.find((r: any) => r.id === '__gift_unlocks__');
            if (giftRow?.data) {
              loadedGifts = {
                'c1-noel': Boolean(giftRow.data['c1-noel']),
                'c2-nouvel-an': Boolean(giftRow.data['c2-nouvel-an']),
              };
              setGiftsUnlocked(loadedGifts);
            }
          } else {
            await supabase.from('sessions').upsert([
              ...INITIAL_SESSIONS.map((s) => ({
                id: s.id,
                data: s,
                updated_at: new Date().toISOString(),
              })),
              {
                id: '__gift_unlocks__',
                data: DEFAULT_GIFTS_UNLOCKED,
                updated_at: new Date().toISOString(),
              },
            ]);
          }

          if (playersRes.data && playersRes.data.length > 0) {
            const dbPlayers = playersRes.data.map(rowToPlayer);
            const merged = mergePlayersList(INITIAL_PLAYERS, dbPlayers);
            loadedPlayers = merged;
            setPlayers(merged);

            if (hasExplicitUserProfile) {
              const matched = merged.find((p) => p.id === lockedProfileId);
              if (matched) {
                lockMyPlayerProfile(matched.id);
                setSelectedRole(matched.roleId || '3L');
                setJoinModalOpen(false);
              }
            }
          } else {
            const toSeed = mergePlayersList(INITIAL_PLAYERS, loadedPlayers);
            loadedPlayers = toSeed;
            setPlayers(toSeed);
            await supabase.from('players').upsert(toSeed.map(playerToRow));
          }

          if (subsRes.data) {
            const mappedSubs = subsRes.data.map((r: any) =>
              rowToSubmission(r, loadedSessions)
            );
            loadedSubs = mappedSubs;
            setSubmissions(mappedSubs);
          }

          if (wallRes.data) {
            const likedSet = getLikedPostsSet();
            const mappedWall = wallRes.data.map((r: any) => rowToWallPost(r, likedSet));
            loadedWall = mappedWall;
            setWallPosts(mappedWall);
          }

          persistLocalSnapshot(
            loadedSessions,
            loadedGifts,
            loadedPlayers,
            lockedProfileId,
            loadedSubs,
            loadedWall,
            hasExplicitUserProfile
          );
        }
      } catch {
        // Fallback localStorage si hors-ligne
      } finally {
        if (active) setHydrated(true);
      }
    };

    loadAllData();

    const channel = supabase
      .channel('xv-noel-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players' },
        async () => {
          const { data } = await supabase.from('players').select('*');
          if (data) {
            const dbList = data.map(rowToPlayer);
            setPlayers(mergePlayersList(INITIAL_PLAYERS, dbList));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sessions' },
        async () => {
          await refreshSessionsFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'submissions' },
        async () => {
          const { data } = await supabase
            .from('submissions')
            .select('*')
            .order('inserted_at', { ascending: false });
          if (data) setSubmissions(data.map((r: any) => rowToSubmission(r, sessions)));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wall_posts' },
        async () => {
          const { data } = await supabase
            .from('wall_posts')
            .select('*')
            .order('inserted_at', { ascending: false });
          if (data) {
            const likedSet = getLikedPostsSet();
            setWallPosts(data.map((r: any) => rowToWallPost(r, likedSet)));
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    persistLocalSnapshot(
      sessions,
      giftsUnlocked,
      players,
      activePlayerId,
      submissions,
      wallPosts,
      hasCompletedOnboarding
    );
  }, [
    hydrated,
    sessions,
    giftsUnlocked,
    players,
    activePlayerId,
    submissions,
    wallPosts,
    hasCompletedOnboarding,
  ]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const currentPlayer =
    players.find((p) => p.id === activePlayerId) || players[0];
  const currentAvatar = AVATARS.find((a) => a.id === currentPlayer.avatarId) || AVATARS[0];
  const currentRoleObj = ROLES.find((r) => r.id === currentPlayer.roleId) || ROLES[1];
  const activeOpenSession = sessions.find((s) => s.id === openSessionId) || null;
  const editingSession =
    sessions.find((s) => s.id === editingSessionId) || sessions[0];

  const getPreviousSessionInTrack = (session: SessionItem): SessionItem | null => {
    if (session.kind !== 'session') return null;
    const trackSessions = sessions.filter(
      (item) => item.kind === 'session' && item.category === session.category
    );
    const idxInTrack = trackSessions.findIndex((item) => item.id === session.id);
    if (idxInTrack <= 0) return null;
    return trackSessions[idxInTrack - 1];
  };

  const isSessionUnlocked = (index: number) => {
    const s = sessions[index];
    if (!s) return false;
    if (s.kind === 'gift') {
      if (s.id === 'c1-noel') return Boolean(giftsUnlocked['c1-noel']);
      if (s.id === 'c2-nouvel-an') return Boolean(giftsUnlocked['c2-nouvel-an']);
      return false;
    }
    if (s.alwaysUnlocked) return true;
    const prevInTrack = getPreviousSessionInTrack(s);
    if (!prevInTrack) return true;
    return currentPlayer.completedIds.includes(prevInTrack.id);
  };

  const getSubmissionStateForSession = (
    sessionId: string
  ): 'none' | 'pending' | 'approved' | 'rejected' => {
    if (currentPlayer.completedIds.includes(sessionId)) return 'approved';
    const matchingSubs = submissions.filter(
      (sub) => sub.playerId === currentPlayer.id && sub.sessionId === sessionId
    );
    if (matchingSubs.length === 0) return 'none';
    return matchingSubs[0].status;
  };

  const santaSessionIndex = (() => {
    const firstUncompletedIndex = sessions.findIndex(
      (s, idx) => isSessionUnlocked(idx) && !currentPlayer.completedIds.includes(s.id)
    );
    if (firstUncompletedIndex === -1) return sessions.length - 1;
    return firstUncompletedIndex;
  })();
  const santaPos = sessions[santaSessionIndex]?.mapPos || sessions[0].mapPos;

  const openSessionModal = async (s: SessionItem, index: number) => {
    const latestList = (await refreshSessionsFromSupabase()) || sessions;
    const latestSession = latestList.find((item) => item.id === s.id) || s;

    if (!isSessionUnlocked(index)) {
      if (latestSession.kind === 'gift') {
        setToast(
          `🎁 "${latestSession.title}" est bloqué : seul le préparateur physique peut l’ouvrir depuis l’Espace Prépa.`
        );
        return;
      }
      const prev = getPreviousSessionInTrack(latestSession);
      setToast(
        prev
          ? `Séance verrouillée : il faut d’abord que le prépa valide ta photo sur "${prev.title}".`
          : 'Cette séance est verrouillée pour le moment.'
      );
      return;
    }
    setOpenSessionId(latestSession.id);
    setEquipmentMode('avec');
    setProofPhotoUrl(null);
    setSecondsLeft(latestSession.defaultSeconds);
    setTimerRunning(false);
    setChronoMode(latestSession.category === 'course' ? 'course' : 'seance');
  };

  const handleToggleGiftUnlock = async (giftId: 'c1-noel' | 'c2-nouvel-an') => {
    const nextValue = !giftsUnlocked[giftId];
    const nextState: GiftUnlockState = {
      ...giftsUnlocked,
      [giftId]: nextValue,
    };
    setGiftsUnlocked(nextState);
    persistLocalSnapshot(
      sessions,
      nextState,
      players,
      activePlayerId,
      submissions,
      wallPosts,
      hasCompletedOnboarding
    );
    const label = giftId === 'c1-noel' ? 'Cadeau de Noël' : 'Cadeau Nouvel An';
    setToast(
      nextValue
        ? `🎁 ${label} est maintenant OUVERT sur le parcours des joueurs !`
        : `🔒 ${label} a été remis en mode BLOQUÉ.`
    );
    await supabase.from('sessions').upsert({
      id: '__gift_unlocks__',
      data: nextState,
      updated_at: new Date().toISOString(),
    });
  };

  const handleRoleSelect = async (roleId: RoleId) => {
    setSelectedRole(roleId);
    const r = ROLES.find((item) => item.id === roleId)!;
    const updatedPlayer: Player = {
      ...currentPlayer,
      roleId,
      poste: r.short,
      group: r.group,
      updatedAt: new Date().toISOString(),
    };
    const nextPlayers = players.map((p) =>
      p.id === currentPlayer.id ? updatedPlayer : p
    );
    setPlayers(nextPlayers);
    persistLocalSnapshot(
      sessions,
      giftsUnlocked,
      nextPlayers,
      currentPlayer.id,
      submissions,
      wallPosts,
      hasCompletedOnboarding
    );
    await supabase.from('players').upsert(playerToRow(updatedPlayer));
  };

  const handleOpenJoinModal = () => {
    setJoinFirstName('');
    setJoinLastName('');
    setJoinRoleId(currentPlayer.roleId);
    setJoinAvatarId(currentPlayer.avatarId);
    setJoinModalOpen(true);
  };

  const handleJoinSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const first = joinFirstName.trim();
    const last = joinLastName.trim();
    if (!first || !last) {
      setToast('Merci de renseigner ton prénom et ton nom.');
      return;
    }
    const roleObj = ROLES.find((r) => r.id === joinRoleId) || ROLES[1];
    const displayName = `${first} ${last}`;
    const normalizedKey = displayName.trim().toLowerCase();
    const existingPlayer = players.find(
      (p) => p.name.trim().toLowerCase() === normalizedKey
    );
    if (existingPlayer) {
      lockMyPlayerProfile(existingPlayer.id);
      setSelectedRole(existingPlayer.roleId);
      setJoinModalOpen(false);
      persistLocalSnapshot(
        sessions,
        giftsUnlocked,
        players,
        existingPlayer.id,
        submissions,
        wallPosts,
        true
      );
      setToast(`Bon retour ${existingPlayer.name} ! Ta progression est chargée.`);
      return;
    }
    const newPlayer: Player = {
      id: `p-${Date.now()}`,
      firstName: first,
      lastName: last,
      name: displayName,
      roleId: roleObj.id,
      poste: roleObj.short,
      group: roleObj.group,
      avatarId: joinAvatarId,
      points: 0,
      trainingMinutes: 0,
      completedIds: [],
      streakCount: 0,
      streakBonusAwarded: false,
      updatedAt: new Date().toISOString(),
    };
    const nextPlayers = [...players, newPlayer];
    setPlayers(nextPlayers);
    lockMyPlayerProfile(newPlayer.id);
    setSelectedRole(roleObj.id);
    setJoinModalOpen(false);
    persistLocalSnapshot(
      sessions,
      giftsUnlocked,
      nextPlayers,
      newPlayer.id,
      submissions,
      wallPosts,
      true
    );
    setToast(`Bienvenue ${displayName} (${roleObj.label}) ! Ton profil est sauvegardé.`);
    await supabase.from('players').upsert(playerToRow(newPlayer));
  };

  const handleCopyPlayerLink = async (player: Player) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('player', player.id);
      await navigator.clipboard.writeText(url.toString());
      setToast(`Lien personnel de ${player.name} copié dans le presse-papiers !`);
    } catch {
      setToast(`Identifiant profil : ${player.id}`);
    }
  };

  const handleDeletePlayer = async (player: Player) => {
    const confirmed = window.confirm(
      `Supprimer définitivement le profil de "${player.name}" (${player.poste}) ainsi que ses photos et ses points ?`
    );
    if (!confirmed) return;

    const nextPlayers = players.filter((p) => p.id !== player.id);
    const nextSubmissions = submissions.filter((s) => s.playerId !== player.id);
    const nextWallPosts = wallPosts.filter((w) => w.playerId !== player.id);

    const fallbackPlayer = nextPlayers[0] || INITIAL_PLAYERS[0];
    const nextActiveId =
      activePlayerId === player.id ? fallbackPlayer.id : activePlayerId;

    setPlayers(nextPlayers);
    setSubmissions(nextSubmissions);
    setWallPosts(nextWallPosts);

    if (activePlayerId === player.id) {
      lockMyPlayerProfile(fallbackPlayer.id);
      setSelectedRole(fallbackPlayer.roleId || '3L');
    }

    persistLocalSnapshot(
      sessions,
      giftsUnlocked,
      nextPlayers,
      nextActiveId,
      nextSubmissions,
      nextWallPosts,
      hasCompletedOnboarding
    );

    setToast(`Profil de ${player.name} supprimé.`);

    await Promise.all([
      supabase.from('players').delete().eq('id', player.id),
      supabase.from('submissions').delete().eq('player_id', player.id),
      supabase.from('wall_posts').delete().eq('player_id', player.id),
    ]);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProofPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleExtraPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setExtraPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleWallPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPostPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateWallPost = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!postDescription.trim() && !postPhotoUrl) {
      setToast('Ajoute une photo ou une description de séance !');
      return;
    }
    const newPost: SessionWallPost = {
      id: `post-${Date.now()}`,
      playerId: currentPlayer.id,
      playerName: currentPlayer.name,
      avatarId: currentPlayer.avatarId,
      poste: currentPlayer.poste,
      caption: postDescription.trim() || 'Séance validée.',
      photoUrl: postPhotoUrl || DEFAULT_FIELD_URL,
      hearts: 1,
      likedByMe: true,
      createdAt: 'À l’instant • Trêve RCA',
    };
    const likedSet = getLikedPostsSet();
    likedSet.add(newPost.id);
    saveLikedPostsSet(likedSet);
    const nextWallPosts = [newPost, ...wallPosts];
    setWallPosts(nextWallPosts);
    setWallPage(0);
    setPostDescription('');
    setPostPhotoUrl(null);
    persistLocalSnapshot(
      sessions,
      giftsUnlocked,
      players,
      activePlayerId,
      submissions,
      nextWallPosts,
      hasCompletedOnboarding
    );
    setToast(`Publication de ${currentPlayer.name} ajoutée au Mur des Séances !`);
    await supabase.from('wall_posts').insert(wallPostToRow(newPost));
  };

  const handleDeleteWallPost = async (post: SessionWallPost) => {
    const confirmed = window.confirm(
      `Supprimer la photo publiée par "${post.playerName}" sur le Mur des Séances ?`
    );
    if (!confirmed) return;

    const nextWallPosts = wallPosts.filter((p) => p.id !== post.id);
    setWallPosts(nextWallPosts);
    setWallPage(0);
    persistLocalSnapshot(
      sessions,
      giftsUnlocked,
      players,
      activePlayerId,
      submissions,
      nextWallPosts,
      hasCompletedOnboarding
    );
    setToast(`Photo de ${post.playerName} supprimée du Mur des Séances.`);
    await supabase.from('wall_posts').delete().eq('id', post.id);
  };

  const handleToggleHeart = async (postId: string) => {
    const targetPost = wallPosts.find((p) => p.id === postId);
    if (!targetPost) return;
    const alreadyLiked = Boolean(targetPost.likedByMe);
    const nextHearts = alreadyLiked ? Math.max(0, targetPost.hearts - 1) : targetPost.hearts + 1;
    const likedSet = getLikedPostsSet();
    if (alreadyLiked) {
      likedSet.delete(postId);
    } else {
      likedSet.add(postId);
    }
    saveLikedPostsSet(likedSet);
    setWallPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, likedByMe: !alreadyLiked, hearts: nextHearts }
          : post
      )
    );
    await supabase
      .from('wall_posts')
      .update({ hearts: nextHearts })
      .eq('id', postId);
  };

  const handleValidateSession = async (s: SessionItem) => {
    if (!proofPhotoUrl) {
      setToast('📷 Photo obligatoire : dépose une photo de ta séance avant de valider !');
      return;
    }

    const modeSuffix =
      s.category === 'fullbody'
        ? equipmentMode === 'avec'
          ? ' (Avec matériel)'
          : ' (Sans matériel)'
        : '';

    const newSubmission: Submission = {
      id: `sub-${Date.now()}`,
      playerId: currentPlayer.id,
      sessionId: s.id,
      playerName: currentPlayer.name,
      avatarId: currentPlayer.avatarId,
      poste: currentPlayer.poste,
      sessionTitle: `${s.title}${modeSuffix}`,
      points: s.points,
      status: 'pending',
      photoUrl: proofPhotoUrl,
      createdAt: 'À l’instant',
    };

    setSubmissions((prev) => [newSubmission, ...prev]);
    setProofPhotoUrl(null);
    setTimerRunning(false);
    setOpenSessionId(null);
    setToast(
      `Photo envoyée pour "${s.title}" ! En attente de validation par le prépa pour débloquer la suite.`
    );

    await supabase.from('submissions').insert(submissionToRow(newSubmission));
  };

  const handleOpenExtraModal = () => {
    setExtraPhotoUrl(null);
    setExtraModalOpen(true);
  };

  const handleSubmitExtra = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!extraPhotoUrl) {
      setToast(
        '📷 Photo obligatoire : merci de joindre une photo de ton activité physique supplémentaire.'
      );
      return;
    }
    const newExtraSubmission: Submission = {
      id: `extra-${Date.now()}`,
      playerId: currentPlayer.id,
      playerName: currentPlayer.name,
      avatarId: currentPlayer.avatarId,
      poste: currentPlayer.poste,
      sessionTitle: 'Activité physique supplémentaire (+30 PTS)',
      points: 30,
      status: 'pending',
      photoUrl: extraPhotoUrl,
      createdAt: 'À l’instant',
    };
    setSubmissions((prev) => [newExtraSubmission, ...prev]);
    setExtraModalOpen(false);
    setExtraPhotoUrl(null);
    setToast(
      `Photo d'activité physique supplémentaire envoyée par ${currentPlayer.name} ! En attente de validation par le prépa.`
    );
    await supabase.from('submissions').insert(submissionToRow(newExtraSubmission));
  };

  const handleCoachSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (coachCode.trim() === COACH_CODE) {
      setCoachUnlocked(true);
      await refreshSessionsFromSupabase();
      setToast('Espace Prépa déverrouillé.');
    } else {
      setToast('Code incorrect.');
    }
  };

  const handleUpdateSubmissionStatus = async (
    id: string,
    nextStatus: 'approved' | 'rejected'
  ) => {
    const sub = submissions.find((item) => item.id === id);
    if (!sub) return;

    const prevStatus = sub.status;
    setSubmissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );

    if (nextStatus === 'approved' && prevStatus !== 'approved') {
      const targetPlayer = players.find((p) => p.id === sub.playerId);
      if (targetPlayer) {
        const cleanTitle = sub.sessionTitle
          .replace(' (Avec matériel)', '')
          .replace(' (Sans matériel)', '');
        const resolvedSessionId =
          sub.sessionId ||
          inferSessionIdFromTitle(sub.sessionTitle, sessions) ||
          inferSessionIdFromTitle(cleanTitle, sessions);
        const sessionObj = resolvedSessionId
          ? sessions.find((s) => s.id === resolvedSessionId)
          : undefined;
        const alreadyCompleted = resolvedSessionId
          ? targetPlayer.completedIds.includes(resolvedSessionId)
          : false;

        const nextStreak = alreadyCompleted
          ? targetPlayer.streakCount
          : targetPlayer.streakCount + 1;
        const unlockedStreakBonus =
          nextStreak >= 3 && !targetPlayer.streakBonusAwarded;
        const pointsGain = alreadyCompleted
          ? 0
          : sub.points + (unlockedStreakBonus ? 30 : 0);
        const minutesGain = alreadyCompleted
          ? 0
          : sessionObj
          ? Math.round(sessionObj.defaultSeconds / 60)
          : 30;
        const nextCompletedIds =
          resolvedSessionId && !alreadyCompleted
            ? [...targetPlayer.completedIds, resolvedSessionId]
            : targetPlayer.completedIds;

        const updatedPlayer: Player = {
          ...targetPlayer,
          points: targetPlayer.points + pointsGain,
          trainingMinutes: targetPlayer.trainingMinutes + minutesGain,
          completedIds: nextCompletedIds,
          streakCount: nextStreak,
          streakBonusAwarded:
            targetPlayer.streakBonusAwarded || unlockedStreakBonus,
          updatedAt: new Date().toISOString(),
        };

        setPlayers((prev) =>
          prev.map((p) => (p.id === updatedPlayer.id ? updatedPlayer : p))
        );
        await supabase.from('players').upsert(playerToRow(updatedPlayer));
      }
      setToast(
        `Photo validée par le prépa pour ${sub.playerName} : points attribués et étape suivante débloquée !`
      );
    } else if (nextStatus === 'rejected') {
      setToast(`Soumission de ${sub.playerName} refusée.`);
    }

    await supabase
      .from('submissions')
      .update({ status: nextStatus })
      .eq('id', id);
  };

  const handleUpdateSessionField = async (
    sessionId: string,
    updater: (prev: SessionItem) => SessionItem
  ) => {
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;
    const updatedSession = updater(target);
    const nextSessions = sessions.map((s) =>
      s.id === sessionId ? updatedSession : s
    );
    setSessions(nextSessions);
    persistLocalSnapshot(
      nextSessions,
      giftsUnlocked,
      players,
      activePlayerId,
      submissions,
      wallPosts,
      hasCompletedOnboarding
    );
    await supabase.from('sessions').upsert({
      id: sessionId,
      data: updatedSession,
      updated_at: new Date().toISOString(),
    });
  };

  const handlePublishSessionUpdate = async (sessionToPublish: SessionItem) => {
    setSyncingSessions(true);
    try {
      const nextSessions = sessions.map((s) =>
        s.id === sessionToPublish.id ? sessionToPublish : s
      );
      setSessions(nextSessions);
      persistLocalSnapshot(
        nextSessions,
        giftsUnlocked,
        players,
        activePlayerId,
        submissions,
        wallPosts,
        hasCompletedOnboarding
      );

      const { error } = await supabase.from('sessions').upsert({
        id: sessionToPublish.id,
        data: sessionToPublish,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        setToast(
          `Modifications enregistrées en local pour "${sessionToPublish.title}" (${error.message}).`
        );
      } else {
        await refreshSessionsFromSupabase();
        setToast(
          `🔄 "${sessionToPublish.title}" actualisée et publiée sur l'écran principal des joueurs !`
        );
      }
    } finally {
      setSyncingSessions(false);
    }
  };

  const pendingSubmissions = submissions.filter((s) => s.status === 'pending');
  const validatedSubmissions = submissions.filter((s) => s.status !== 'pending');
  const displayedSubmissions =
    validationTab === 'pending' ? pendingSubmissions : validatedSubmissions;

  const sortedPlayers = [...players].sort((a, b) => b.points - a.points);
  const demoPlayerIds = new Set(INITIAL_PLAYERS.map((p) => p.id));
  const createdPlayers = sortedPlayers.filter((p) => !demoPlayerIds.has(p.id));
  const top3Global = sortedPlayers.slice(0, 3);
  const avantsPoints = players
    .filter((p) => p.group === 'Avants')
    .reduce((sum, p) => sum + p.points, 0);
  const troisQuartsPoints = players
    .filter((p) => p.group === 'Trois-quarts')
    .reduce((sum, p) => sum + p.points, 0);
  const totalClashPoints = avantsPoints + troisQuartsPoints;
  const avantsPct =
    totalClashPoints > 0 ? Math.round((avantsPoints / totalClashPoints) * 100) : 50;
  const troisQuartsPct = totalClashPoints > 0 ? 100 - avantsPct : 50;
  const totalWallPages = Math.max(1, Math.ceil(wallPosts.length / 3));
  const safeWallPage = Math.min(wallPage, totalWallPages - 1);
  const visibleWallPosts = wallPosts.slice(safeWallPage * 3, safeWallPage * 3 + 3);
  const topHeartsPostId = [...wallPosts].sort((a, b) => b.hearts - a.hearts)[0]?.id;
  const trailPoints = sessions.map((s) => `${s.mapPos.x},${s.mapPos.y}`).join(' ');

  const giftDisplayLines = activeOpenSession
    ? activeOpenSession.blocks[0]?.lines.filter((l) => l.trim().length > 0) ||
      [activeOpenSession.consigneByRole[selectedRole]].filter(Boolean)
    : [];

  const activeSessionSubtitle = activeOpenSession
    ? activeOpenSession.category === 'fullbody' &&
      activeOpenSession.subtitleByEquipment?.[equipmentMode]
      ? activeOpenSession.subtitleByEquipment[equipmentMode]
      : activeOpenSession.subtitle
    : '';

  const activeSessionConsigne = activeOpenSession
    ? activeOpenSession.category === 'fullbody' &&
      activeOpenSession.consigneByEquipment?.[equipmentMode]
      ? activeOpenSession.consigneByEquipment[equipmentMode][selectedRole]
      : activeOpenSession.consigneByRole[selectedRole]
    : '';

  const activeSessionBlocks = activeOpenSession
    ? activeOpenSession.category === 'fullbody' &&
      activeOpenSession.blocksByEquipment?.[equipmentMode]
      ? activeOpenSession.blocksByEquipment[equipmentMode]
      : activeOpenSession.blocks
    : [];

  const editableSubtitleValue =
    editingSession.category === 'fullbody' &&
    editingSession.subtitleByEquipment?.[coachEditEquipment] !== undefined
      ? editingSession.subtitleByEquipment[coachEditEquipment]
      : editingSession.subtitle;

  const editableBlocksValue =
    editingSession.category === 'fullbody' &&
    editingSession.blocksByEquipment?.[coachEditEquipment]
      ? editingSession.blocksByEquipment[coachEditEquipment]
      : editingSession.blocks;

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-y-auto overflow-x-hidden bg-[#070b14] text-slate-100 flex flex-col lg:flex-row">
      {/* BARRE LATÉRALE GAUCHE : ESPACE STRICT DU JOUEUR */}
      <aside className="w-full lg:w-60 shrink-0 bg-[#0b1120] border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col justify-between p-4">
        <div className="space-y-5">
          <div className="flex flex-col items-center text-center gap-2">
            <img
              src={DEFAULT_LOGO_URL}
              alt="Logo du club"
              className="w-16 h-16 rounded-2xl object-contain bg-slate-900/80 border border-sky-400/50 p-1"
            />
            <h1 className="font-extrabold text-base text-white">Le XV de Noël</h1>
          </div>
          <nav className="grid grid-cols-3 lg:grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={async () => {
                setActiveTab('map');
                await refreshSessionsFromSupabase();
              }}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition text-left ${
                activeTab === 'map'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/50'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <span>🎄</span>
              <span className="truncate">Challenge Noël</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('podiums')}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition text-left ${
                activeTab === 'podiums'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/50'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <span>🏆</span>
              <span className="truncate">Podiums</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coach')}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition text-left ${
                activeTab === 'coach'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/50'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <span>🛡️</span>
              <span className="truncate">Espace Prépa (Validation)</span>
            </button>
          </nav>
        </div>
        <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-3">
          {hasCompletedOnboarding ? (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-lg">
                {currentAvatar.emoji}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white truncate">{currentPlayer.name}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {currentPlayer.poste} • Série {currentPlayer.streakCount}/3
                </p>
              </div>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-amber-400/10 border border-amber-400/30 text-[11px] text-amber-200 font-semibold">
              Profil non configuré — crée ou retrouve ton profil pour démarrer.
            </div>
          )}
          <button
            type="button"
            onClick={handleOpenJoinModal}
            className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition"
          >
            🔗 Créer / Retrouver mon profil
          </button>
        </div>
      </aside>

      {/* ZONE PRINCIPALE PLEIN ÉCRAN */}
      <div className="flex-1 flex flex-col min-w-0 w-full bg-[#070b14]">
        <header className="bg-[#0b1120]/95 border-b border-slate-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img
              src={DEFAULT_LOGO_URL}
              alt="Logo Rugby Club Amiénois"
              className="w-6 h-6 rounded-md object-contain bg-slate-900/80 border border-sky-400/40 p-0.5"
            />
            <span className="text-sm font-black tracking-wide text-white">
              Rugby Club Amiénois 🎅
            </span>
            {dbConnected && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-bold text-emerald-300">
                ● En direct
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenExtraModal}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition"
            >
              + Activité physique supplémentaire <span className="text-amber-400">+30 PTS</span>
            </button>
            <div className="px-3 py-1.5 rounded-full bg-slate-800/90 border border-amber-400/30 text-xs font-black text-amber-400">
              🪙 {hasCompletedOnboarding ? currentPlayer.points : 0} PTS
            </div>
          </div>
        </header>

        {toast && (
          <div className="mx-4 mt-2.5 flex items-center justify-between bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 px-4 py-2 rounded-xl text-xs font-semibold">
            <span>✅ {toast}</span>
            <button type="button" onClick={() => setToast(null)}>
              ✖
            </button>
          </div>
        )}

        {badgeInfo && (
          <div className="mx-4 mt-2.5 flex items-center justify-between gap-3 bg-slate-900 border border-amber-400/60 text-amber-100 px-4 py-2.5 rounded-xl text-xs">
            <span>
              <strong className="text-amber-300">
                {badgeInfo.emoji} {badgeInfo.label}
              </strong>{' '}
              ({badgeInfo.playerName}) : {badgeInfo.meaning}
            </span>
            <button
              type="button"
              onClick={() => setBadgeInfo(null)}
              className="text-slate-400 hover:text-white font-bold shrink-0"
            >
              ✖
            </button>
          </div>
        )}

        <main className="flex-1 px-4 py-3 w-full flex flex-col space-y-3">
          {activeTab === 'map' && (
            <>
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <span>🎄</span>
                  <span>Challenge Noël (21 déc. – 2 janv.)</span>
                </h2>
                <p className="text-xs text-slate-300">
                  • Photo obligatoire pour envoyer une séance → déblocage de la séance suivante uniquement après validation du prépa • Muscu : choix Avec ou Sans matériel.
                </p>
              </div>
              <div className="relative flex-1 min-h-[720px] w-full rounded-2xl border border-slate-700/80 bg-gradient-to-b from-slate-800 via-emerald-950 to-slate-900 overflow-hidden shadow-2xl">
                <img
                  src={DEFAULT_FIELD_URL}
                  alt="Terrain enneigé"
                  className="absolute inset-0 w-full h-full object-cover opacity-70 pointer-events-none"
                />
                <div className="absolute inset-0 bg-slate-950/25 pointer-events-none" />
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
                >
                  <polyline
                    points={trailPoints}
                    fill="none"
                    stroke="#fde047"
                    strokeWidth="0.85"
                    strokeDasharray="1.6 1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div
                  style={{ left: '60%', top: '5%' }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-[6] text-2xl pointer-events-none drop-shadow"
                  aria-hidden="true"
                >
                  ⭐
                </div>
                <div
                  style={{
                    left: `${santaPos.x}%`,
                    top: `${santaPos.y}%`,
                    transform: 'translate(-150%, -50%)',
                  }}
                  className="absolute z-20 pointer-events-none transition-all duration-700 ease-out flex items-center"
                >
                  <span className="px-2 py-1 rounded-xl bg-rose-600 text-white text-xs font-black shadow-lg whitespace-nowrap">
                    🎅🛷
                  </span>
                </div>
                {sessions.map((s, idx) => {
                  const unlocked = isSessionUnlocked(idx);
                  const subState = getSubmissionStateForSession(s.id);
                  const isValidated = subState === 'approved';
                  const isPending = subState === 'pending';
                  const isExtra = s.kind === 'extra';
                  const isGift = s.kind === 'gift';
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => openSessionModal(s, idx)}
                      style={{ left: `${s.mapPos.x}%`, top: `${s.mapPos.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center group ${
                        !unlocked ? 'opacity-65' : ''
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center text-base border-2 shadow-xl transition transform ${
                          unlocked ? 'group-hover:scale-110' : 'cursor-not-allowed'
                        } ${
                          !unlocked
                            ? 'bg-slate-900/95 border-slate-600 text-slate-400'
                            : isValidated
                            ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                            : isPending
                            ? 'bg-amber-500 border-amber-200 text-slate-950'
                            : isGift
                            ? 'bg-amber-400 border-white text-slate-950'
                            : isExtra
                            ? 'bg-purple-600 border-amber-300 text-white'
                            : 'bg-slate-900/95 border-amber-400/80 text-amber-300'
                        }`}
                      >
                        {!unlocked ? '🔒' : isGift ? '🎁' : isExtra ? '🔥' : '🏉'}
                      </div>
                      {!unlocked && (
                        <span className="mt-0.5 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-600 text-slate-300 text-[9px] font-black uppercase tracking-wider shadow">
                          BLOQUÉ
                        </span>
                      )}
                      {unlocked && isValidated && (
                        <span className="mt-0.5 px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow">
                          VALIDÉ
                        </span>
                      )}
                      {unlocked && !isValidated && isPending && (
                        <span className="mt-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow">
                          EN ATTENTE PRÉPA
                        </span>
                      )}
                      {unlocked && !isValidated && !isPending && isExtra && (
                        <span className="mt-0.5 px-1.5 py-0.5 rounded bg-purple-600 text-white text-[9px] font-black uppercase tracking-wider shadow">
                          EXTRA
                        </span>
                      )}
                      <span className="mt-0.5 px-2 py-0.5 rounded bg-slate-950/90 border border-white/10 text-[10px] font-bold text-white whitespace-nowrap max-w-[135px] truncate shadow">
                        {s.mapLabel}
                      </span>
                      <span className="text-[9px] font-semibold text-amber-200 bg-slate-950/80 px-1.5 rounded mt-0.5 max-w-[135px] truncate">
                        {s.mapSubLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'podiums' && (
            <div className="space-y-6 w-full">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <span>🎄</span>
                  <span>Challenge Noël • Podiums</span>
                </h2>
                <p className="text-xs text-slate-300">
                  • Photo obligatoire pour envoyer une séance → déblocage de la séance suivante uniquement après validation du prépa • 3 séances d&apos;affilée = badge et points bonus.
                </p>
              </div>
              <section className="bg-[#0b1120] border border-amber-400/45 rounded-2xl p-5 space-y-2 shadow-lg">
                <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                  1. Classement Global • Podium
                </p>
                <PodiumMarches
                  list={top3Global}
                  emptyText="Aucun joueur classé."
                  onSelectBadge={(b, playerName) =>
                    setBadgeInfo({ ...b, playerName })
                  }
                />
              </section>
              <section className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5 space-y-3">
                <p className="text-xs font-black uppercase tracking-wider text-sky-400">
                  2. Clash Avants / Trois-Quarts
                </p>
                <div className="flex items-center justify-between text-xs sm:text-sm font-black">
                  <span className="text-amber-300">
                    🦏 Avants • <span className="text-white">{avantsPoints} PTS</span>
                  </span>
                  <span className="text-sky-300">
                    Trois-Quarts 🐆 • <span className="text-white">{troisQuartsPoints} PTS</span>
                  </span>
                </div>
                <div className="w-full h-6 rounded-full bg-slate-800 overflow-hidden flex border border-slate-700 font-black text-[11px]">
                  <div
                    style={{ width: `${avantsPct}%` }}
                    className="h-full bg-amber-400 text-slate-950 flex items-center justify-center transition-all duration-300 shrink-0"
                  >
                    {avantsPct >= 12 ? `${avantsPct}%` : ''}
                  </div>
                  <div
                    style={{ width: `${troisQuartsPct}%` }}
                    className="h-full bg-sky-500 text-white flex items-center justify-center transition-all duration-300 shrink-0"
                  >
                    {troisQuartsPct >= 12 ? `${troisQuartsPct}%` : ''}
                  </div>
                </div>
              </section>
              <section className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5 space-y-4">
                <p className="text-xs font-black uppercase tracking-wider text-emerald-400">
                  3. Podiums par Poste
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {ROLES.map((role) => {
                    const roleTop3 = sortedPlayers
                      .filter((p) => p.roleId === role.id)
                      .slice(0, 3);
                    return (
                      <div
                        key={role.id}
                        className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 space-y-2"
                      >
                        <h3 className="font-black text-sm text-white border-b border-slate-800 pb-2 text-center">
                          {role.label}
                        </h3>
                        <PodiumMarches
                          list={roleTop3}
                          emptyText="Pas encore de joueur sur ce poste."
                          onSelectBadge={(b, playerName) =>
                            setBadgeInfo({ ...b, playerName })
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                      4. Mur des Séances
                    </p>
                    <p className="text-xs text-slate-400">
                      Ajoute une photo de séance et sa description, et vote avec des cœurs ❤️.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeWallPage === 0}
                      onClick={() => setWallPage((p) => Math.max(0, p - 1))}
                      aria-label="Publications précédentes"
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700 text-xs font-black text-white transition"
                    >
                      ←
                    </button>
                    <span className="text-[11px] font-bold text-slate-400">
                      {safeWallPage + 1} / {totalWallPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeWallPage >= totalWallPages - 1}
                      onClick={() => setWallPage((p) => Math.min(totalWallPages - 1, p + 1))}
                      aria-label="Publications suivantes"
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700 text-xs font-black text-white transition"
                    >
                      →
                    </button>
                  </div>
                </div>
                <form
                  onSubmit={handleCreateWallPost}
                  className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <input
                    type="text"
                    value={postDescription}
                    onChange={(e) => setPostDescription(e.target.value)}
                    placeholder={`Description de la séance pour ${currentPlayer.name} (ex: 6,5 km en 31 min...)`}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="text-xs font-bold text-slate-300 cursor-pointer">
                      📷 Photo de la séance :
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleWallPhotoUpload}
                        className="block mt-1 text-[11px] text-slate-400"
                      />
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition"
                    >
                      Publier sur le Mur des Séances
                    </button>
                  </div>
                  {postPhotoUrl && (
                    <img
                      src={postPhotoUrl}
                      alt="Aperçu séance"
                      className="w-32 h-24 object-cover rounded-xl border border-amber-400/50"
                    />
                  )}
                </form>

                {visibleWallPosts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Aucune photo publiée pour le moment. Sois le premier à partager ta séance !
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {visibleWallPosts.map((post) => (
                      <article
                        key={post.id}
                        className="bg-slate-900/85 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <img
                            src={post.photoUrl}
                            alt={post.caption}
                            className="w-full h-40 object-cover border-b border-slate-800"
                          />
                          <div className="p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xl shrink-0">
                                  {AVATARS.find((a) => a.id === post.avatarId)?.emoji || '🏉'}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-white truncate">
                                    {post.playerName}
                                  </p>
                                  <p className="text-[10px] text-slate-400 truncate">
                                    {post.poste} • {post.createdAt}
                                  </p>
                                </div>
                              </div>
                              {post.id === topHeartsPostId && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-[10px] font-black text-amber-300 shrink-0">
                                  ⭐ Top Cœurs
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                              {post.caption}
                            </p>
                          </div>
                        </div>
                        <div className="px-4 py-3 border-t border-slate-800/80 flex items-center justify-between">
                          <span className="text-xs text-slate-400">Voter</span>
                          <button
                            type="button"
                            onClick={() => handleToggleHeart(post.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                              post.likedByMe
                                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-rose-400/50'
                            }`}
                          >
                            ❤️ {post.hearts}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'coach' && (
            <div className="space-y-6 w-full">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <span>🎄</span>
                  <span>Challenge Noël • Espace Prépa</span>
                </h2>
                <p className="text-xs text-slate-300">
                  • Valide ou refuse les photos • Consulte ou supprime les profils créés • Supprime les photos du mur si besoin • Ouvre les cadeaux & actualise les séances.
                </p>
              </div>
              {!coachUnlocked ? (
                <div className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5">
                  <form onSubmit={handleCoachSubmit} className="space-y-3">
                    <h3 className="text-base font-black text-white">
                      🛡️ Accès Staff
                    </h3>
                    <p className="text-xs text-slate-400">
                      Entre le code préparateur physique pour voir les profils créés, valider les photos, modérer le mur et gérer le parcours.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="password"
                        value={coachCode}
                        onChange={(e) => setCoachCode(e.target.value)}
                        placeholder="Entrer code"
                        className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
                      >
                        Déverrouiller
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  {/* NAVIGATION INTERNE ESPACE PRÉPA */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b1120] border border-slate-800 rounded-2xl p-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCoachSectionTab('validations')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                          coachSectionTab === 'validations'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        📸 Validations ({pendingSubmissions.length} en attente)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoachSectionTab('profiles')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                          coachSectionTab === 'profiles'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        👥 Profils créés ({createdPlayers.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoachSectionTab('wall')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                          coachSectionTab === 'wall'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        🖼️ Mur photos ({wallPosts.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoachSectionTab('sessions')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                          coachSectionTab === 'sessions'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        🎄 Cadeaux & Séances ({sessions.length})
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCoachUnlocked(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                    >
                      Verrouiller
                    </button>
                  </div>

                  {/* ONGLET 1 : VALIDATION DES PHOTOS */}
                  {coachSectionTab === 'validations' && (
                    <section className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-base font-black text-white">
                          Validation des photos ({submissions.length} au total)
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setValidationTab('pending')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-black border transition ${
                              validationTab === 'pending'
                                ? 'bg-amber-400 text-slate-950 border-amber-300'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                            }`}
                          >
                            ⏳ À valider ({pendingSubmissions.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setValidationTab('validated')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-black border transition ${
                              validationTab === 'validated'
                                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                            }`}
                          >
                            ✅ Déjà validé ({validatedSubmissions.length})
                          </button>
                        </div>
                      </div>

                      {displayedSubmissions.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">
                          {validationTab === 'pending'
                            ? 'Aucune photo en attente de validation pour le moment.'
                            : 'Aucune photo traitée dans cet onglet pour le moment.'}
                        </p>
                      ) : (
                        <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                          {displayedSubmissions.map((sub) => (
                            <div
                              key={sub.id}
                              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                              <div className="flex items-start gap-3">
                                <span className="text-2xl">
                                  {AVATARS.find((a) => a.id === sub.avatarId)?.emoji || '🏉'}
                                </span>
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-black text-sm text-white">
                                      {sub.playerName}
                                    </span>
                                    <span className="text-xs text-slate-400">
                                      • {sub.poste} {sub.createdAt ? `• ${sub.createdAt}` : ''}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                        sub.status === 'approved'
                                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                          : sub.status === 'rejected'
                                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                      }`}
                                    >
                                      {sub.status === 'approved'
                                        ? 'Photo validée'
                                        : sub.status === 'rejected'
                                        ? 'Refusée'
                                        : 'À valider'}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-sky-300">
                                    {sub.sessionTitle} (+{sub.points} PTS)
                                  </p>
                                  {sub.photoUrl && (
                                    <img
                                      src={sub.photoUrl}
                                      alt={`Preuve ${sub.playerName}`}
                                      className="w-28 h-20 object-cover rounded-xl border border-slate-700 mt-1.5"
                                    />
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {sub.status !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateSubmissionStatus(sub.id, 'approved')}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                                  >
                                    ✅ Valider la photo
                                  </button>
                                )}
                                {sub.status !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateSubmissionStatus(sub.id, 'rejected')}
                                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-500/50 text-slate-200 hover:text-rose-200 font-bold text-xs transition"
                                  >
                                    Refuser
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {/* ONGLET 2 : PROFILS CRÉÉS */}
                  {coachSectionTab === 'profiles' && (
                    <section className="bg-[#0b1120] border border-amber-400/40 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                            Suivi des inscriptions
                          </p>
                          <h3 className="text-base font-black text-white mt-0.5">
                            {createdPlayers.length} profil{createdPlayers.length > 1 ? 's' : ''} créé{createdPlayers.length > 1 ? 's' : ''} par les joueurs
                          </h3>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs font-bold">
                          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-amber-300">
                            🦏 Avants : {createdPlayers.filter((p) => p.group === 'Avants').length}
                          </span>
                          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-sky-300">
                            🐆 Trois-Quarts : {createdPlayers.filter((p) => p.group === 'Trois-quarts').length}
                          </span>
                        </div>
                      </div>

                      {createdPlayers.length === 0 ? (
                        <p className="text-xs text-slate-400 py-3">
                          Aucun joueur n&apos;a encore créé son profil.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {createdPlayers.map((p) => (
                            <div
                              key={p.id}
                              className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col justify-between gap-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="text-2xl shrink-0">
                                    {AVATARS.find((a) => a.id === p.avatarId)?.emoji || '🏉'}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-sm font-black text-white truncate">{p.name}</p>
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {p.poste} ({p.group})
                                    </p>
                                  </div>
                                </div>
                                <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-xs font-black text-amber-300 shrink-0">
                                  {p.points} PTS
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                                <span>
                                  {p.completedIds.length} séance(s) • Série {p.streakCount}/3
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyPlayerLink(p)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition"
                                  >
                                    🔗 Lien
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePlayer(p)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-600 border border-rose-500/40 text-rose-200 hover:text-white font-bold transition"
                                  >
                                    🗑️ Supprimer
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {/* ONGLET 3 : MODÉRATION DES PHOTOS DU MUR */}
                  {coachSectionTab === 'wall' && (
                    <section className="bg-[#0b1120] border border-amber-400/40 rounded-2xl p-5 space-y-4">
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                          Modération • Mur des Séances
                        </p>
                        <h3 className="text-base font-black text-white mt-0.5">
                          Photos publiées sur le Mur ({wallPosts.length})
                        </h3>
                      </div>

                      {wallPosts.length === 0 ? (
                        <p className="text-xs text-slate-400 py-3">
                          Aucune photo publiée sur le Mur des Séances pour le moment.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {wallPosts.map((post) => (
                            <div
                              key={post.id}
                              className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                            >
                              <div>
                                <img
                                  src={post.photoUrl}
                                  alt={post.caption}
                                  className="w-full h-36 object-cover border-b border-slate-800"
                                />
                                <div className="p-3.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-white truncate">
                                      {post.playerName} • {post.poste}
                                    </span>
                                    <span className="text-xs font-bold text-rose-300 shrink-0">
                                      ❤️ {post.hearts}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-300">{post.caption}</p>
                                </div>
                              </div>
                              <div className="px-3.5 py-2.5 border-t border-slate-800 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteWallPost(post)}
                                  className="px-3 py-1.5 rounded-xl bg-rose-950/90 hover:bg-rose-600 border border-rose-500/40 text-rose-200 hover:text-white text-xs font-black transition"
                                >
                                  🗑️ Supprimer la photo
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {/* ONGLET 4 : CADEAUX & ÉDITION DES SÉANCES */}
                  {coachSectionTab === 'sessions' && (
                    <>
                      <section className="bg-[#0b1120] border border-amber-400/45 rounded-2xl p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                              Contrôle des Cadeaux & Synchronisation Programmation
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Les cadeaux restent bloqués par défaut tant que tu ne cliques pas ici pour les ouvrir.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={syncingSessions}
                            onClick={() => syncAllProgramToSupabase(INITIAL_SESSIONS, giftsUnlocked)}
                            className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-black text-xs transition"
                          >
                            ⚡ Forcer la nouvelle programmation
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleGiftUnlock('c1-noel')}
                            className={`px-4 py-2.5 rounded-xl text-xs font-black border transition ${
                              giftsUnlocked['c1-noel']
                                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300'
                            }`}
                          >
                            {giftsUnlocked['c1-noel']
                              ? '✅ Cadeau Noël Ouvert (Cliquer pour bloquer)'
                              : '🎁 Ouvrir Cadeau Noël'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleGiftUnlock('c2-nouvel-an')}
                            className={`px-4 py-2.5 rounded-xl text-xs font-black border transition ${
                              giftsUnlocked['c2-nouvel-an']
                                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300'
                            }`}
                          >
                            {giftsUnlocked['c2-nouvel-an']
                              ? '✅ Cadeau Nouvel An Ouvert (Cliquer pour bloquer)'
                              : '🥂 Ouvrir Cadeau Nouvel An'}
                          </button>
                        </div>
                      </section>

                      <section className="bg-[#0b1120] border border-amber-400/40 rounded-2xl p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                              Aperçu Terrain & Édition en Direct des Séances
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Modifie le texte d&apos;une séance ou d&apos;un cadeau puis clique sur <strong>Actualiser</strong> pour pousser la mise à jour vers l&apos;écran joueur.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={syncingSessions}
                            onClick={() => handlePublishSessionUpdate(editingSession)}
                            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-black text-xs transition shadow"
                          >
                            {syncingSessions ? 'Actualisation...' : '🔄 Actualiser'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                          <div className="lg:col-span-5 relative h-[340px] rounded-2xl border border-slate-700 bg-gradient-to-b from-slate-800 via-emerald-950 to-slate-900 overflow-hidden">
                            <img
                              src={DEFAULT_FIELD_URL}
                              alt="Petit terrain RCA"
                              className="absolute inset-0 w-full h-full object-cover opacity-70 pointer-events-none"
                            />
                            <div className="absolute inset-0 bg-slate-950/25 pointer-events-none" />
                            <svg
                              viewBox="0 0 100 100"
                              preserveAspectRatio="none"
                              className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
                            >
                              <polyline
                                points={trailPoints}
                                fill="none"
                                stroke="#fde047"
                                strokeWidth="0.85"
                                strokeDasharray="1.6 1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            {sessions.map((s) => {
                              const isSelected = s.id === editingSession.id;
                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => {
                                    setEditingSessionId(s.id);
                                    setCoachEditEquipment('avec');
                                  }}
                                  style={{ left: `${s.mapPos.x}%`, top: `${s.mapPos.y}%` }}
                                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center group"
                                >
                                  <div
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm border-2 transition ${
                                      isSelected
                                        ? 'bg-amber-400 border-white text-slate-950 scale-110 shadow-lg'
                                        : 'bg-slate-900/90 border-slate-600 text-slate-200'
                                    }`}
                                  >
                                    {s.kind === 'gift' ? '🎁' : s.kind === 'extra' ? '🔥' : '🏉'}
                                  </div>
                                  <span
                                    className={`mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold max-w-[95px] truncate ${
                                      isSelected
                                        ? 'bg-amber-400 text-slate-950'
                                        : 'bg-slate-950/85 text-slate-200'
                                    }`}
                                  >
                                    {s.mapLabel}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-black text-amber-300">
                                Édition : {editingSession.title}
                              </span>
                              <select
                                value={editingSession.id}
                                onChange={(e) => {
                                  setEditingSessionId(e.target.value);
                                  setCoachEditEquipment('avec');
                                }}
                                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                              >
                                {sessions.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.mapLabel} ({s.badgeDate})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {editingSession.category === 'fullbody' && (
                              <div className="flex items-center gap-2 pt-1">
                                <span className="text-[11px] font-black uppercase text-slate-400">
                                  Version éditée :
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setCoachEditEquipment('avec')}
                                  className={`px-3 py-1 rounded-lg text-xs font-black border transition ${
                                    coachEditEquipment === 'avec'
                                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                                      : 'bg-slate-950 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  🏋️ Avec matériel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCoachEditEquipment('sans')}
                                  className={`px-3 py-1 rounded-lg text-xs font-black border transition ${
                                    coachEditEquipment === 'sans'
                                      ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                                      : 'bg-slate-950 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  🤸 Sans matériel
                                </button>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <label className="text-[11px] font-bold text-slate-300 space-y-1">
                                <span>Titre</span>
                                <input
                                  type="text"
                                  value={editingSession.title}
                                  onChange={(e) =>
                                    handleUpdateSessionField(editingSession.id, (prev) => ({
                                      ...prev,
                                      title: e.target.value,
                                    }))
                                  }
                                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                                />
                              </label>
                              <label className="text-[11px] font-bold text-slate-300 space-y-1">
                                <span>Sous-titre</span>
                                <input
                                  type="text"
                                  value={editableSubtitleValue}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    handleUpdateSessionField(editingSession.id, (prev) => {
                                      if (prev.category === 'fullbody') {
                                        return {
                                          ...prev,
                                          subtitleByEquipment: {
                                            avec:
                                              coachEditEquipment === 'avec'
                                                ? val
                                                : prev.subtitleByEquipment?.avec ||
                                                  prev.subtitle,
                                            sans:
                                              coachEditEquipment === 'sans'
                                                ? val
                                                : prev.subtitleByEquipment?.sans ||
                                                  prev.subtitle,
                                          },
                                        };
                                      }
                                      return { ...prev, subtitle: val };
                                    });
                                  }}
                                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                                />
                              </label>
                            </div>

                            {editableBlocksValue.map((block, bIdx) => (
                              <div key={bIdx} className="space-y-1.5 pt-1">
                                <input
                                  type="text"
                                  value={block.heading}
                                  onChange={(e) => {
                                    const newHeading = e.target.value;
                                    handleUpdateSessionField(editingSession.id, (prev) => {
                                      if (
                                        prev.category === 'fullbody' &&
                                        prev.blocksByEquipment
                                      ) {
                                        return {
                                          ...prev,
                                          blocksByEquipment: {
                                            ...prev.blocksByEquipment,
                                            [coachEditEquipment]: prev.blocksByEquipment[
                                              coachEditEquipment
                                            ].map((b, idx) =>
                                              idx === bIdx ? { ...b, heading: newHeading } : b
                                            ),
                                          },
                                        };
                                      }
                                      return {
                                        ...prev,
                                        blocks: prev.blocks.map((b, idx) =>
                                          idx === bIdx ? { ...b, heading: newHeading } : b
                                        ),
                                      };
                                    });
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-[11px] font-black text-amber-300"
                                />
                                <textarea
                                  rows={3}
                                  value={block.lines.join('\n')}
                                  onChange={(e) => {
                                    const updatedLines = e.target.value.split('\n');
                                    handleUpdateSessionField(editingSession.id, (prev) => {
                                      if (
                                        prev.category === 'fullbody' &&
                                        prev.blocksByEquipment
                                      ) {
                                        return {
                                          ...prev,
                                          blocksByEquipment: {
                                            ...prev.blocksByEquipment,
                                            [coachEditEquipment]: prev.blocksByEquipment[
                                              coachEditEquipment
                                            ].map((b, idx) =>
                                              idx === bIdx ? { ...b, lines: updatedLines } : b
                                            ),
                                          },
                                        };
                                      }
                                      return {
                                        ...prev,
                                        consigneByRole:
                                          prev.kind === 'gift' && bIdx === 0
                                            ? {
                                                '5D': updatedLines.join(' '),
                                                '3L': updatedLines.join(' '),
                                                '34': updatedLines.join(' '),
                                              }
                                            : prev.consigneByRole,
                                        blocks: prev.blocks.map((b, idx) =>
                                          idx === bIdx
                                            ? { ...b, lines: updatedLines }
                                            : b
                                        ),
                                      };
                                    });
                                  }}
                                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 leading-relaxed"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </section>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* MODALE SÉANCE / CADEAU */}
      {activeOpenSession && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            setTimerRunning(false);
            setOpenSessionId(null);
          }}
        >
          <div
            className="bg-[#0b1120] border border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold">
                    {activeOpenSession.badgeDate}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold">
                    {activeOpenSession.pointsLabel}
                  </span>
                  <span className="text-xs text-slate-400">{activeOpenSession.deadlineText}</span>
                </div>
                <h2 className="text-xl font-black text-white">{activeOpenSession.title}</h2>
                <p className="text-xs text-slate-400">{activeSessionSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setOpenSessionId(null);
                }}
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
              >
                ✖
              </button>
            </div>

            {activeOpenSession.kind === 'gift' ? (
              <div className="bg-amber-500/15 border border-amber-400/50 rounded-2xl p-5 space-y-2">
                {giftDisplayLines.map((line, i) => (
                  <p key={i} className="text-sm sm:text-base font-bold text-amber-100 leading-relaxed">
                    {line}
                  </p>
                ))}
              </div>
            ) : (
              <>
                {activeOpenSession.category === 'fullbody' && (
                  <div className="bg-amber-400/10 border border-amber-400/40 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Choix de séance :
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEquipmentMode('avec')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black border transition ${
                          equipmentMode === 'avec'
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        🏋️ Avec matériel
                      </button>
                      <button
                        type="button"
                        onClick={() => setEquipmentMode('sans')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black border transition ${
                          equipmentMode === 'sans'
                            ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        🤸 Sans matériel
                      </button>
                    </div>
                  </div>
                )}

                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Mon Poste ({currentRoleObj.group})
                    </span>
                    <div className="flex gap-1.5">
                      {ROLES.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleRoleSelect(r.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                            selectedRole === r.id
                              ? 'bg-blue-600 border-blue-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          {r.short}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-blue-950/40 border border-blue-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase text-blue-300">
                        {activeOpenSession.consigneLabel}
                      </p>
                      <p className="text-base font-black text-white">
                        {activeSessionConsigne}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 font-semibold">
                      {activeOpenSession.consigneRightHint}
                    </span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {activeSessionBlocks.map((block, i) => (
                    <div
                      key={i}
                      className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-1.5"
                    >
                      <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                        {block.heading}
                      </p>
                      <ul className="space-y-1 text-xs sm:text-sm text-slate-200">
                        {block.lines.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                      ⏱️ Chronomètre Séance
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setChronoMode('seance');
                          setTimerRunning(false);
                          setSecondsLeft(activeOpenSession.defaultSeconds || 40 * 60);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          chronoMode === 'seance'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Séance
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setChronoMode('course');
                          setTimerRunning(false);
                          setSecondsLeft(45 * 60);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          chronoMode === 'course'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Course
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 rounded-xl p-3 border border-slate-800">
                    <span className="font-mono text-2xl font-black text-white">
                      {formatChrono(secondsLeft)}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTimerRunning((v) => !v)}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                      >
                        {timerRunning ? '⏸ Pause' : '▶ Démarrer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setSecondsLeft(
                            chronoMode === 'course'
                              ? 45 * 60
                              : activeOpenSession.defaultSeconds || 40 * 60
                          );
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                      >
                        ↺ Reset
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              <label className="block text-xs font-bold text-slate-300">
                📷 Photo preuve (obligatoire pour envoyer au prépa) :
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProofUpload}
                  className="block w-full mt-1.5 text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white file:font-semibold"
                />
              </label>
              {proofPhotoUrl && (
                <img
                  src={proofPhotoUrl}
                  alt="Aperçu preuve"
                  className="w-28 h-20 object-cover rounded-xl border border-amber-400/50"
                />
              )}
              {getSubmissionStateForSession(activeOpenSession.id) === 'pending' && (
                <p className="text-xs font-bold text-amber-300">
                  ⏳ Ta photo est déjà envoyée et en attente de validation par le préparateur physique.
                </p>
              )}
              <button
                type="button"
                onClick={() => handleValidateSession(activeOpenSession)}
                disabled={!proofPhotoUrl}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-black text-sm transition"
              >
                ✅ Envoyer ma photo au prépa ({activeOpenSession.pointsLabel})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE ACTIVITÉ SUPPLÉMENTAIRE */}
      {extraModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setExtraModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitExtra}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0b1120] border border-slate-700 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white">
                + Activité physique supplémentaire
              </h2>
              <button
                type="button"
                onClick={() => setExtraModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 text-xs"
              >
                ✖
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Insère une photo de ton activité physique supplémentaire pour gagner{' '}
              <span className="text-amber-400 font-black">+30 PTS</span> après validation du prépa.
            </p>
            <label className="block text-xs font-bold text-slate-300">
              📷 Photo de l&apos;activité physique (obligatoire) :
              <input
                type="file"
                accept="image/*"
                required
                onChange={handleExtraPhotoUpload}
                className="block w-full mt-2 text-xs text-slate-400 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-amber-400 file:text-slate-950 file:font-extrabold"
              />
            </label>
            {extraPhotoUrl && (
              <img
                src={extraPhotoUrl}
                alt="Aperçu activité physique"
                className="w-full h-40 object-cover rounded-2xl border border-amber-400/50"
              />
            )}
            <button
              type="submit"
              disabled={!extraPhotoUrl}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-black text-sm transition"
            >
              ✅ Envoyer la photo (+30 PTS)
            </button>
          </form>
        </div>
      )}

      {/* MODALE CRÉATION / CONNEXION PROFIL JOUEUR */}
      {joinModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (hasCompletedOnboarding) setJoinModalOpen(false);
          }}
        >
          <form
            onSubmit={handleJoinSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0b1120] border border-slate-700 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white">🔗 Créer ou retrouver mon profil</h2>
              {hasCompletedOnboarding && (
                <button
                  type="button"
                  onClick={() => setJoinModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 text-xs"
                >
                  ✖
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {hasCompletedOnboarding
                ? 'Tu peux retrouver un autre profil existant ou en créer un nouveau.'
                : 'Renseigne ton prénom, ton nom, ton poste et ton avatar pour démarrer. Tu n’auras plus à le refaire ensuite.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={joinFirstName}
                onChange={(e) => setJoinFirstName(e.target.value)}
                placeholder="Prénom"
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
              <input
                type="text"
                required
                value={joinLastName}
                onChange={(e) => setJoinLastName(e.target.value)}
                placeholder="Nom"
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-300">Poste :</p>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setJoinRoleId(r.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition ${
                      joinRoleId === r.id
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {r.short}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-300">Avatar :</p>
              <div className="grid grid-cols-5 gap-2">
                {AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setJoinAvatarId(av.id)}
                    className={`py-2 rounded-xl text-xl border transition ${
                      joinAvatarId === av.id
                        ? 'bg-amber-400/20 border-amber-400'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    {av.emoji}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm transition"
            >
              Valider et sauvegarder mon espace
            </button>
          </form>
        </div>
      )}
    </div>
  );
}