function getDateOffset(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultData() {
  const yesterday = getDateOffset(-1);

  return {
    operators: [
      { id: 'op-emirhan', name: 'Emirhan' },
      { id: 'op-sezer', name: 'Sezer' },
    ],
    devices: [
      { id: 'dev-1', name: 'iPhone 14 Pro (E1)', operatorId: 'op-emirhan' },
      { id: 'dev-2', name: 'Samsung S23 (E2)', operatorId: 'op-emirhan' },
      { id: 'dev-3', name: 'Xiaomi 13T (E3)', operatorId: 'op-emirhan' },
      { id: 'dev-4', name: 'iPhone 13 (S1)', operatorId: 'op-sezer' },
      { id: 'dev-5', name: 'Samsung A54 (S2)', operatorId: 'op-sezer' },
      { id: 'dev-6', name: 'Redmi Note 13 (S3)', operatorId: 'op-sezer' },
    ],
    accounts: [
      { id: 'acc-1', email: 'ahmet.yilmaz.ist34@gmail.com' },
      { id: 'acc-2', email: 'mehmet.kaya.tr@gmail.com' },
      { id: 'acc-3', email: 'zeynep.demir89@gmail.com' },
      { id: 'acc-4', email: 'caner.ozturk.m@gmail.com' },
      { id: 'acc-5', email: 'elif.arslan.k@gmail.com' },
      { id: 'acc-6', email: 'burak.celik.34@gmail.com' },
      { id: 'acc-7', email: 'selin.aydin.ist@gmail.com' },
      { id: 'acc-8', email: 'murat.sahin.tr@gmail.com' },
      { id: 'acc-9', email: 'deniz.koc.92@gmail.com' },
      { id: 'acc-10', email: 'emre.yildiz.saha@gmail.com' },
    ],
    locations: [
      { id: 'loc-1', name: 'Kadıköy Merkez Lokasyonu', note: 'Anadolu Yakası' },
      { id: 'loc-2', name: 'Beşiktaş Çarşı Noktası', note: 'Avrupa Yakası' },
      { id: 'loc-3', name: 'Ümraniye Sanayi Bölgesi', note: 'Anadolu Yakası' },
      { id: 'loc-4', name: 'Gebze Merkez Şube', note: 'Kocaeli Sınırı' },
      { id: 'loc-5', name: 'Tuzla Marina Hattı', note: 'Anadolu Yakası' },
    ],
    tasks: [
      {
        id: 'task-seed-1',
        date: yesterday,
        time: '10:18',
        minutes: 618,
        operatorId: 'op-emirhan',
        operatorName: 'Emirhan',
        deviceId: 'dev-1',
        deviceName: 'iPhone 14 Pro (E1)',
        accountId: 'acc-1',
        accountEmail: 'ahmet.yilmaz.ist34@gmail.com',
        locationId: 'loc-1',
        locationName: 'Kadıköy Merkez Lokasyonu',
        status: 'done',
        completedAt: `${yesterday}T10:21:00.000Z`,
      },
      {
        id: 'task-seed-2',
        date: yesterday,
        time: '14:43',
        minutes: 883,
        operatorId: 'op-sezer',
        operatorName: 'Sezer',
        deviceId: 'dev-4',
        deviceName: 'iPhone 13 (S1)',
        accountId: 'acc-2',
        accountEmail: 'mehmet.kaya.tr@gmail.com',
        locationId: 'loc-1',
        locationName: 'Kadıköy Merkez Lokasyonu',
        status: 'done',
        completedAt: `${yesterday}T14:47:00.000Z`,
      },
      {
        id: 'task-seed-3',
        date: yesterday,
        time: '11:37',
        minutes: 697,
        operatorId: 'op-emirhan',
        operatorName: 'Emirhan',
        deviceId: 'dev-2',
        deviceName: 'Samsung S23 (E2)',
        accountId: 'acc-3',
        accountEmail: 'zeynep.demir89@gmail.com',
        locationId: 'loc-2',
        locationName: 'Beşiktaş Çarşı Noktası',
        status: 'done',
        completedAt: `${yesterday}T11:41:00.000Z`,
      },
    ],
    qualityChecklist: [
      {
        id: 'qc-1',
        text: 'Konum servislerini aktif tutun ve ilgili lokasyonun yakınında/bölgesinde olduğunuzu doğrulayın.',
      },
      {
        id: 'qc-2',
        text: 'Hedef profilde en az 1-2 dakika inceleme yapın (fotoğraflar, çalışma saatleri, yol tarifi).',
      },
      {
        id: 'qc-3',
        text: 'Aynı lokasyona peş peşe işlem yapmayın; planlanan 3.5 - 4 saatlik aralıklara sadık kalın.',
      },
      {
        id: 'qc-4',
        text: 'Her görev öncesi doğru cihaz ve doğru e-posta hesabı eşleşmesini kontrol edin.',
      },
      {
        id: 'qc-5',
        text: 'Mobil veri / ağ bağlantısını doğrulayarak doğal kullanıcı akışını koruyun.',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
