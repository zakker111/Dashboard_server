/* Home server dashboard mockup — demo data.
   Every value in this file is invented for a public portfolio page.
   No real host name, address, person, device, token or secret is included.
   Nothing here is fetched: the page only reads this object. */

window.DASHBOARD_DATA = {
  meta: {
    host: 'dashboard.example.lan',
    mockAsOf: '2026-12-09 21:40',
    note: 'Demo page. Every value is invented.'
  },

  location: {
    place: 'Example Street 12, Sampletown',
    coords: '60.0123° N · 24.0123° E',
    accuracy: 24,
    age: '2 min ago',
    source: 'Demo fix (GPS + Wi-Fi)'
  },

  distance: {
    walked: 3.4,
    ridden: 5.2,
    total7: 61.8,
    unit: 'km',
    days: [
      { day: 'Thu', km: 4.2 },
      { day: 'Fri', km: 2.8 },
      { day: 'Sat', km: 6.1 },
      { day: 'Sun', km: 0.9 },
      { day: 'Mon', km: 7.4 },
      { day: 'Tue', km: 5.3 },
      { day: 'Wed', km: 3.4 }
    ]
  },

  intruder: {
    time: '03:14',
    date: '2026-12-08',
    address: 'Example Street 12, Sampletown',
    cam: 'Phone front camera (demo)'
  },

  tracks: [
    { name: 'Morning walk', time: '08:12', dist: '1.2 km', dur: '18 min' },
    { name: 'Ride to shop', time: '11:40', dist: '2.8 km', dur: '9 min' },
    { name: 'Walk to park', time: '15:05', dist: '0.9 km', dur: '12 min' },
    { name: 'Evening ride', time: '18:22', dist: '4.1 km', dur: '14 min' }
  ],

  journey: {
    from: 'Example Street 12',
    to: 'Example Station',
    leave: '12:00',
    results: [
      { time: '12:04 → 12:31', dur: '27 min', legs: 'walk 4 min · 50 · walk 3 min' },
      { time: '12:19 → 12:44', dur: '25 min', legs: 'walk 2 min · 51 · walk 5 min' },
      { time: '12:26 → 12:58', dur: '32 min', legs: 'walk 6 min · 55 · walk 2 min' }
    ]
  },

  weather: {
    temp: 4,
    feels: 1,
    cond: 'Light snow',
    wind: 3.1,
    gust: 6.4,
    humidity: 84,
    pressure: 1012,
    unit: '°C'
  },

  rain: {
    nextHour: 0.4,
    today: 2.1,
    chance: 55,
    next6: [0.4, 0.2, 0.6, 0.3, 0.1, 0.0],
    unit: 'mm'
  },

  network: {
    status: 'Online',
    ping: 8.2,
    jitter: 1.4,
    loss: 0,
    dns: 12,
    dnsName: 'gateway.example.lan',
    gateway: '10.0.0.1',
    internet: 'up'
  },

  history: {
    label: 'CPU load, last 24 h (fake sample)',
    values: [12, 15, 11, 9, 14, 22, 31, 28, 19, 16, 21, 34, 42, 38, 27, 24, 29, 36, 33, 25, 20, 18, 16, 14]
  },

  cpu: {
    usage: 17,
    load1: 0.42,
    load5: 0.51,
    load15: 0.48,
    cores: 8,
    processes: 312,
    threads: 1044
  },

  memory: {
    used: 6.1,
    total: 16,
    swapUsed: 0.4,
    swapTotal: 4,
    unit: 'GB'
  },

  disk: {
    used: 214,
    total: 512,
    unit: 'GB',
    fs: 'ext4 (demo)'
  },

  ssd: {
    health: 'Good',
    lifeLeft: 94,
    tbWritten: 12.4,
    hours: 8412,
    temp: 34,
    faultsMedia: 0,
    faultsOther: 0
  },

  diskUse: {
    readSpeed: 12.4,
    writeSpeed: 3.1,
    speedUnit: 'MB/s',
    readToday: 48.2,
    writeToday: 11.6,
    todayUnit: 'GB'
  },

  battery: {
    percent: 87,
    state: 'Discharging',
    timeLeft: '3 h 12 min',
    cycles: 214,
    health: 92,
    power: 8.4
  },

  cpuTemp: {
    now: 47,
    max: 71,
    fan: 1180,
    unit: '°C'
  },

  gpuTemp: {
    now: 39,
    hotspot: 44,
    fan: 0,
    unit: '°C'
  },

  laptop: {
    model: 'ExampleBook 14 (mock)',
    uptime: '6 d 4 h 12 min',
    os: 'ExampleOS 12 (demo)',
    kernel: '6.0.0-example'
  },

  gameServers: [
    { name: 'Minecraft (demo)', players: 2, max: 10, status: 'online', port: 25565, uptime: '4 d 2 h' },
    { name: 'Valheim (demo)', players: 0, max: 8, status: 'offline', port: 2456, uptime: '—' }
  ],

  security: {
    failedLogins: 3,
    window: 'last 24 h',
    newPorts: 1,
    failedServices: 0,
    lastFail: '2026-12-08 22:41',
    note: 'All events are invented.'
  },

  pihole: {
    blockedPercent: 21.4,
    queries: 18204,
    blocked: 3896,
    topDomain: 'ads.example.com',
    topCount: 412,
    status: 'Enabled'
  },

  devices: [
    { name: 'laptop', ip: '10.0.0.21', seen: 'now' },
    { name: 'phone-a', ip: '10.0.0.34', seen: '3 min ago' },
    { name: 'tv', ip: '10.0.0.51', seen: '18 min ago' },
    { name: 'printer', ip: '10.0.0.60', seen: '2 h ago' },
    { name: 'home-server', ip: '10.0.0.5', seen: 'now' }
  ],

  github: {
    repos: 14,
    stars: 83,
    lastPush: '2026-12-08',
    url: 'https://example.com/portfolio'
  }
};
