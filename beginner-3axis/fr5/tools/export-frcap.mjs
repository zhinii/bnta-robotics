// Stage only public frontend files for the official controller-generated starter.
// This intentionally does not invent a proprietary .frcap package format.
import {mkdir,copyFile,readFile,writeFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const output=process.argv[2];if(!output)throw Error('Usage: node fr5/tools/export-frcap.mjs <new-output-folder>');
const dest=path.resolve(output);try{await access(dest);throw Error('Output already exists. Choose a new staging folder.');}catch(e){if(e.code!=='ENOENT')throw e;}
const files=['fr5/index.html','fr5/workspace.css','fr5/workspace.mjs','fr5/profile.mjs','fr5/rig.mjs','fr5/assets/fr5-standard.glb','fr5/assets/collision-hulls.mjs','fr5/assets/PROVENANCE.json','fr5/session.mjs','fr5/i18n.mjs','fr5/scene.mjs','challenge-kinematics.mjs','challenge-number-pad.mjs','challenge-i18n.mjs','challenge.css','bnta-tree.png','vendor/three/build/three.module.js','vendor/three/build/three.core.js','vendor/three/examples/jsm/controls/OrbitControls.js','vendor/three/examples/jsm/loaders/GLTFLoader.js','vendor/three/examples/jsm/utils/BufferGeometryUtils.js','vendor/three/LICENSE'];
files.push('fr5/tooling.mjs','fr5/tool-models.mjs','fr5/tool-scene.mjs','fr5/tool-panel.mjs','fr5/tool-i18n.mjs','fr5/tool-hash.mjs','vendor/three/examples/jsm/loaders/STLLoader.js','vendor/three/examples/jsm/loaders/OBJLoader.js','vendor/three/examples/jsm/libs/meshopt_decoder.module.js','vendor/three/examples/jsm/libs/MESHOPT-LICENSE.md');
files.push('fr5/environment.mjs','fr5/environment-panel.mjs','fr5/environment-i18n.mjs','fr5/workspace-file.mjs','vendor/three-mesh-bvh/mesh-bvh.js','vendor/three-mesh-bvh/LICENSE');
for(const file of files){const target=path.join(dest,'public/bnta-fr5',file);await mkdir(path.dirname(target),{recursive:true});if(file==='fr5/index.html')await writeFile(target,(await readFile(path.join(root,file),'utf8')).replace('<body>','<body data-host="frcap">'));else await copyFile(path.join(root,file),target);}
await writeFile(path.join(dest,'BNTAWorkspace.vue'),`<script setup>\nconst workspaceUrl = import.meta.env.BASE_URL + 'bnta-fr5/fr5/';\n</script>\n<template><iframe :src="workspaceUrl" title="BNTA FR5 / BNTA FR5 工作台" /></template>\n<style scoped>iframe {width:100%;height:100dvh;min-height:600px;border:0;display:block;}</style>\n`);
console.log('Frontend staged at '+dest+'. Use the official controller-generated FRCap starter to package; controller motion remains disabled.');
