from pathlib import Path
import hashlib,json,shutil,subprocess,sys
ROOT=Path(__file__).resolve().parent
def prepare(deps):
    deps=Path(deps).resolve(); nm=deps/'node_modules'; v=ROOT/'vendor';v.mkdir(exist_ok=True)
    lock=json.loads((deps/'package-lock.json').read_text()); rows=[]
    specs=[
      ('phaser','3.90.0','dist/phaser.min.js','phaser.js','LICENSE.md'),
      ('kaplay','3001.0.19','dist/kaplay.js','kaplay.js','LICENSE.md'),
      ('boardgame.io','0.50.2','dist/boardgameio.min.js','boardgame.js','LICENSE'),
      ('wavefunctioncollapse','2.1.0',None,'wfc.js','LICENSE'),
      ('@dimforge/rapier2d-compat','0.19.3',None,'rapier.js',None)]
    for name,ver,src,out,license in specs:
        package=nm/name;meta=json.loads((package/'package.json').read_text());entry=lock['packages']['node_modules/'+name]
        if meta['version']!=ver or entry['version']!=ver:raise ValueError('Package pin mismatch '+name)
        if src:shutil.copyfile(package/src,v/out)
        else:
            entry_file,global_name=('wfc-entry.cjs','LensWFC') if name=='wavefunctioncollapse' else ('rapier-entry.mjs','LensPhysics')
            subprocess.run([str(nm/'.bin/esbuild'),str(ROOT/entry_file),'--bundle','--platform=browser','--format=iife','--global-name='+global_name,'--minify','--outfile='+str(v/out)],check=True,env={**__import__('os').environ,'NODE_PATH':str(nm)})
        if license:
            lic=v/(name+'-LICENSE.txt');shutil.copyfile(package/license,lic)
        else:
            lic=v/'rapier-LICENSE.txt'
            git_blob=hashlib.sha1(b'blob '+str(lic.stat().st_size).encode()+b'\0'+lic.read_bytes()).hexdigest()
            if git_blob!='e579674df63f86fde1903c3295a7125d15d83826':raise ValueError('Rapier upstream license changed')
        rows.append({'package':name,'version':ver,'declared_license':meta.get('license'),'license_note':'Additional machine-learning restrictions in actual license; source-available, not unqualified MIT.' if name=='kaplay' else ('Apache-2.0 license from exact npm gitHead 0fd32c1cbbc7018af36f09b190c16ce72fbb9301; package omitted license bytes.' if name.startswith('@dimforge/') else 'See included license text.'),'integrity':entry['integrity'],'resolved':entry['resolved'],'file':out,'sha256':hashlib.sha256((v/out).read_bytes()).hexdigest(),'license':lic.name,'license_sha256':hashlib.sha256(lic.read_bytes()).hexdigest()})
    expected=ROOT/'ENGINE-LOCK.json'
    if expected.exists() and json.loads(expected.read_text())!=rows:raise ValueError('Reconstructed runtime differs from committed engine lock')
    expected.write_text(json.dumps(rows,indent=2)+'\n')
    for f in ['package.json','package-lock.json']:
        if (deps/f).resolve()!=(ROOT/f).resolve():shutil.copyfile(deps/f,ROOT/f)
    # Keep notices for all dependencies, including dependencies of the unused server package.
    notices=[]
    for path in sorted(lock['packages']):
        if not path:continue
        package=deps/path
        if not package.is_dir():continue
        for f in sorted(package.glob('LICENSE*'))+sorted(package.glob('NOTICE*')):
            if f.is_file() and f.stat().st_size<200000:notices.append(path+'/'+f.name+'\n'+f.read_text(errors='replace'))
    (v/'THIRD-PARTY-NOTICES.txt').write_text('\n\n'.join(notices))
if __name__=='__main__':prepare(sys.argv[1])
