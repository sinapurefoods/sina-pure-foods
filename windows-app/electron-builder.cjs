const daily = process.env.SINA_APP === 'daily';
const icon = daily ? 'assets/daily-ledger.ico' : 'assets/daftar-hesab.ico';
module.exports = {
  appId: daily ? 'com.sinapurefoods.dailyledger' : 'com.sinapurefoods.daftarhesab',
  productName: daily ? 'Sina Pure Foods - Daily Ledger' : 'Sina Pure Foods - Daftar Hesab',
  directories: { output: daily ? 'dist/daily' : 'dist/hesab' },
  files: ['main.cjs', 'assets/*.ico'],
  win: { icon, target: [{ target: 'nsis', arch: ['x64'] }] },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: daily ? 'دفتر اليومية' : 'دفتر الحساب'
  }
};