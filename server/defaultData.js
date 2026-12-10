export const DATA_SCHEMA_VERSION = 2;

export const DEFAULT_LOCATION_URLS = {
  'loc-gebze': 'https://maps.app.goo.gl/NwfC8ZsgC9AUw3PDA',
  'loc-bagcilar': 'https://g.page/r/CRDR3VUCHrCYEBI/review',
};

/**
 * Non-destructively fills missing default review URLs on existing saved data
 * without touching any completed tasks or user edits.
 */
export function enrichDataDefaults(data) {
  if (!data || !Array.isArray(data.locations)) return data;
  let changed = false;
  const locations = data.locations.map((loc) => {
    if (!loc.reviewUrl && DEFAULT_LOCATION_URLS[loc.id]) {
      changed = true;
      return { ...loc, reviewUrl: DEFAULT_LOCATION_URLS[loc.id] };
    }
    return loc;
  });
  return changed ? { ...data, locations } : data;
}

export function createDefaultData() {
  const legacyDate = '2026-12-09';

  const operators = [
    { id: 'op-sezer', name: 'Sezer' },
    { id: 'op-emirhan', name: 'Emirhan' },
  ];

  const devices = [
    // Sezer'in telefonları
    { id: 'dev-s1', name: 'Samsung (Sezer)', operatorId: 'op-sezer' },
    { id: 'dev-s2', name: 'Vivo (Sezer)', operatorId: 'op-sezer' },
    { id: 'dev-s3', name: 'Hatice (Annem)', operatorId: 'op-sezer' },
    { id: 'dev-s4', name: 'Ecem', operatorId: 'op-sezer' },
    { id: 'dev-s5', name: 'Ahsen', operatorId: 'op-sezer' },

    // Emirhan'ın telefonları
    { id: 'dev-e1', name: 'iPhone', operatorId: 'op-emirhan' },
    { id: 'dev-e2', name: 'Vivo', operatorId: 'op-emirhan' },
    { id: 'dev-e3', name: 'Münevver (Annem)', operatorId: 'op-emirhan' },
    { id: 'dev-e4', name: 'Necati (Babam)', operatorId: 'op-emirhan' },
    { id: 'dev-e5', name: 'Öykü', operatorId: 'op-emirhan' },
  ];

  const accounts = [
    // 1 - Samsung (Sezer)
    { id: 'acc-s1-1', email: 'Ahmetyasinsezer2@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-2', email: 'Asezeerr@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-3', email: 'saffiantt@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-4', email: 'rustemesenli123@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-5', email: 'Yunusemrebaykaptan@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-6', email: 'aysedundar726@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-7', email: 'ali58emir1@gmail.com', deviceId: 'dev-s1' },
    { id: 'acc-s1-8', email: 'ayazerarslann@gmail.com', deviceId: 'dev-s1' },

    // 2 - Vivo (Sezer)
    { id: 'acc-s2-1', email: 'Esra1yalcin2@gmail.com', deviceId: 'dev-s2' },

    // 3 - Hatice (Annem)
    { id: 'acc-s3-1', email: 'Hefe7480@gmail.com', deviceId: 'dev-s3' },
    { id: 'acc-s3-2', email: 'ddursunn75@gmail.com', deviceId: 'dev-s3' },

    // 4 - Ecem
    { id: 'acc-s4-1', email: 'ecemsnaa1907@gmail.com', deviceId: 'dev-s4' },
    { id: 'acc-s4-2', email: 'baristoprak798@gmail.com', deviceId: 'dev-s4' },
    { id: 'acc-s4-3', email: 'ecemsena056@gmail.com', deviceId: 'dev-s4' },

    // 5 - Ahsen
    { id: 'acc-s5-1', email: 'ahsenmail@gmail.com', deviceId: 'dev-s5' },

    // 1 - iPhone (Emirhan)
    { id: 'acc-e1-1', email: 'ahmetyagci177@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-2', email: 'songultasci101@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-3', email: 'songultasci72@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-4', email: 'yagcitunahan7@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-5', email: 'baykaptan89@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-6', email: 'tasaferhat551@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-7', email: 'marmaracekicim@gmail.com', deviceId: 'dev-e1' },
    { id: 'acc-e1-8', email: 'orgurvural55@gmail.com', deviceId: 'dev-e1' },
    {
      id: 'acc-e1-9',
      email: 'gebzecekicitr@gmail.com',
      deviceId: 'dev-e1',
      excludedLocationIds: ['loc-gebze'],
    },

    // 2 - Vivo (Emirhan)
    { id: 'acc-e2-1', email: 'emirhanekin94@gmail.com', deviceId: 'dev-e2' },
    { id: 'acc-e2-2', email: 'sultanbeylicambalkon@gmail.com', deviceId: 'dev-e2' },
    { id: 'acc-e2-3', email: 'couplesapp94@gmail.com', deviceId: 'dev-e2' },
    { id: 'acc-e2-4', email: 'emirhanekin52@gmail.com', deviceId: 'dev-e2' },

    // 3 - Münevver (Annem)
    { id: 'acc-e3-1', email: 'munevvertasci57@gmail.com', deviceId: 'dev-e3' },
    { id: 'acc-e3-2', email: '42fehmiye@gmail.com', deviceId: 'dev-e3' },

    // 4 - Necati (Babam)
    { id: 'acc-e4-1', email: 'esraemirhan2652@gmail.com', deviceId: 'dev-e4' },
    { id: 'acc-e4-2', email: 'necatitasci57@gmail.com', deviceId: 'dev-e4' },

    // 5 - Öykü
    { id: 'acc-e5-1', email: 'geminianti34@gmail.com', deviceId: 'dev-e5' },
    { id: 'acc-e5-2', email: 'oykue03@gmail.com', deviceId: 'dev-e5' },
    { id: 'acc-e5-3', email: 'byzrtkn@gmail.com', deviceId: 'dev-e5' },
  ];

  const locations = [
    {
      id: 'loc-gebze',
      name: 'Gebze faruk abi çekici',
      note: '',
      reviewUrl: 'https://maps.app.goo.gl/NwfC8ZsgC9AUw3PDA',
    },
    {
      id: 'loc-bagcilar',
      name: 'Bağcılar çekici',
      note: '',
      reviewUrl: 'https://g.page/r/CRDR3VUCHrCYEBI/review',
    },
  ];

  const makeLegacyTask = (id, accountId, locationId, time, minutes) => {
    const acc = accounts.find((a) => a.id === accountId);
    const dev = devices.find((d) => d.id === acc.deviceId);
    const op = operators.find((o) => o.id === dev.operatorId);
    const loc = locations.find((l) => l.id === locationId);
    return {
      id,
      date: legacyDate,
      time,
      minutes,
      operatorId: op.id,
      operatorName: op.name,
      deviceId: dev.id,
      deviceName: dev.name,
      accountId: acc.id,
      accountEmail: acc.email,
      locationId: loc.id,
      locationName: loc.name,
      status: 'done',
      requiresPhoto: false,
      isLegacy: true,
      completedAt: `${legacyDate}T${time}:00.000Z`,
    };
  };

  // Geçmişte yapılmış gerçek yorumlar
  const tasks = [
    // Bağcılar çekici (6 yapıldı)
    makeLegacyTask('task-hist-1', 'acc-s1-1', 'loc-bagcilar', '10:00', 600),
    makeLegacyTask('task-hist-2', 'acc-s1-2', 'loc-bagcilar', '11:00', 660),
    makeLegacyTask('task-hist-3', 'acc-s1-7', 'loc-bagcilar', '12:00', 720),
    makeLegacyTask('task-hist-4', 'acc-s2-1', 'loc-bagcilar', '13:00', 780),
    makeLegacyTask('task-hist-5', 'acc-s3-1', 'loc-bagcilar', '14:00', 840),
    makeLegacyTask('task-hist-6', 'acc-s3-2', 'loc-bagcilar', '15:00', 900),

    // Gebze faruk abi çekici (4 yapıldı)
    makeLegacyTask('task-hist-7', 'acc-s1-1', 'loc-gebze', '10:30', 630),
    makeLegacyTask('task-hist-8', 'acc-s1-2', 'loc-gebze', '11:30', 690),
    makeLegacyTask('task-hist-9', 'acc-s3-1', 'loc-gebze', '14:30', 870),
    makeLegacyTask('task-hist-10', 'acc-s3-2', 'loc-gebze', '15:30', 930),
  ];

  const qualityChecklist = [
    {
      id: 'qc-1',
      text: 'Konum servislerini aktif tutun ve doğru bölgede olduğunuzu kontrol edin.',
    },
    {
      id: 'qc-2',
      text: 'Hedef işletme profilinde en az 1-2 dakika inceleme yapın (fotoğraflar, detaylar, yol tarifi).',
    },
    {
      id: 'qc-3',
      text: 'Aynı işletmeye peş peşe işlem yapmayın; planlanan saat aralıklarına sadık kalın.',
    },
    {
      id: 'qc-4',
      text: 'Her 4 yorumdan 1 tanesini mutlaka fotoğraflı olarak paylaşın (Fotoğraflı etiketli görevler).',
    },
    {
      id: 'qc-5',
      text: 'İşlem öncesi doğru telefon ve doğru e-posta hesabının açık olduğunu doğrulayın.',
    },
  ];

  return {
    schemaVersion: DATA_SCHEMA_VERSION,
    operators,
    devices,
    accounts,
    locations,
    tasks,
    qualityChecklist,
    updatedAt: new Date().toISOString(),
  };
}
