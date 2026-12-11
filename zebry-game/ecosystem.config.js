module.exports = {
  apps: [{
    name: 'zebry-game',
    script: 'src/index.js',
    cwd: '/opt/zebry-game',
    instances: 1,                 // PAS de cluster : un seul bot Discord = un seul process
    autorestart: true,
    max_memory_restart: '500M',
    env: { NODE_ENV: 'production' },
    error_file: '/var/log/zebry/error.log',
    out_file: '/var/log/zebry/out.log',
    time: true,
    restart_delay: 5000,
  }],
};