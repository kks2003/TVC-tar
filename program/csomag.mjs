// Kész program összerakása: node program/csomag.mjs [win32|linux|darwin] [x64|arm64] [célmappa]
import {packager} from '@electron/packager';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ITT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [platform=process.platform,arch=process.arch,out=path.join(ITT,'kesz')]=process.argv.slice(2);
console.log((await packager({dir:ITT,out,platform,arch,overwrite:true,name:'TVC-tar',executableName:'TVC-tar',appBundleId:'hu.tvc.tar',
  icon:path.join(ITT,'ikon','tvctar'),win32metadata:{ProductName:'TVC-tár',FileDescription:'TVC-tár',CompanyName:'TVC-tár'},
  ignore:[/^\/kesz($|\/)/,/^\/node_modules($|\/)/,/^\/README\.md$/,/^\/(emulatorok|programok|gyujtemeny|upload)($|\/)/,/^\/program\/(anyag|archiv|csomag|csomagok|crclista|emulatorok|macalairas|telepito)\.mjs$/,/^\/(telepito|weboldal)($|\/)/,/^\/package-lock\.json$/]})).join('\n'));
