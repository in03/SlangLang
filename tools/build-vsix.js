#!/usr/bin/env node
// Packs the VS Code extension. A .vsix is a zip with a couple of manifests in it.
const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");
const { zipSync, strToU8 } = require("fflate");

const dir = path.join(__dirname, "..", "editor", "vscode");

module.exports = function buildVsix(file) {
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  const bundle = esbuild.buildSync({
    entryPoints: [path.join(dir, "extension.js")], bundle: true, minify: true, write: false,
    platform: "node", format: "cjs", target: "node18", external: ["vscode"], logLevel: "error",
  }).outputFiles[0].text;
  const read = (f) => new Uint8Array(fs.readFileSync(path.join(dir, f)));
  const types = { json: "application/json", js: "application/javascript", md: "text/markdown", vsixmanifest: "text/xml", txt: "text/plain" };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, zipSync({
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${Object.entries(types).map(([ext, type]) => `<Default Extension=".${ext}" ContentType="${type}"/>`).join("")}</Types>`),
    "extension.vsixmanifest": strToU8(`<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${pkg.name}" Version="${pkg.version}" Publisher="${pkg.publisher}"/>
    <DisplayName>${pkg.displayName}</DisplayName>
    <Description xml:space="preserve">${pkg.description}</Description>
    <Tags>slang,SlangLang,__ext_slang</Tags>
    <Categories>${pkg.categories.join(",")}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${pkg.engines.vscode}"/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace"/>
    </Properties>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/readme.md" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/changelog.md" Addressable="true"/>
  </Assets>
</PackageManifest>`),
    "extension/package.json": read("package.json"),
    "extension/readme.md": read("README.md"),
    "extension/changelog.md": read("CHANGELOG.md"),
    "extension/extension.js": strToU8(bundle),
    "extension/language-configuration.json": read("language-configuration.json"),
    "extension/syntaxes/slanglang.tmLanguage.json": read("syntaxes/slanglang.tmLanguage.json"),
  }));
};

if (require.main === module) {
  const out = path.join(__dirname, "..", "dist", "slanglang.vsix");
  module.exports(out);
  console.log(`Built ${path.relative(process.cwd(), out)}. Install it with: code --install-extension ${path.relative(process.cwd(), out)}`);
}
