// Set icon + version info on the Windows exe (no Wine needed).
const ResEdit = require('resedit');
const PE = require('pe-library');
const fs = require('fs');
const [exe, ico, ver] = process.argv.slice(2);
const data = fs.readFileSync(exe);
const exeObj = PE.NtExecutable.from(data, { ignoreCert: true });
const res = PE.NtExecutableResource.from(exeObj);
const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(ico));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const gid = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, lang, iconFile.icons.map(i => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
const v = ver.split('.').map(Number);
vi.setFileVersion(v[0], v[1], v[2], 0, 1033); vi.setProductVersion(v[0], v[1], v[2], 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  CompanyName: 'Lahy Space', FileDescription: 'Lahy Qalam - calligraphy & logo maker', ProductName: 'Lahy Qalam',
  InternalName: 'LahyQalam', OriginalFilename: 'LahyQalam.exe', LegalCopyright: '(c) 2026 Lahy Space', FileVersion: ver, ProductVersion: ver,
});
vi.outputToResourceEntries(res.entries);
res.outputResource(exeObj);
fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
console.log('resources updated', exe);
