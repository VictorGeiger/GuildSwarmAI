"""Create and recover an owner-held signing key. Never print or commit passwords."""
import base64, getpass, hashlib, json, os, re, subprocess, sys
from pathlib import Path

def run(args, **kwargs):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE, **kwargs).stdout

def keytool(key, password, create=False):
    env = dict(os.environ, SIGN_PASSWORD=password)
    args = ['keytool','-keystore',str(key),'-storetype','PKCS12','-storepass:env','SIGN_PASSWORD','-alias','release']
    if create:
        if key.exists(): raise SystemExit('Existing key protected. Choose verify instead.')
        run(args+['-genkeypair','-keyalg','RSA','-keysize','3072','-validity','10950','-dname','CN=GuildSwarmAI Android Release'],env=env)
        if os.name!='nt': key.chmod(0o600)
    cert=run(args+['-exportcert'],env=env)
    return hashlib.sha256(cert).hexdigest()

def main():
    directory=Path.home()/'.guildswarmai-signing'
    directory.mkdir(mode=0o700,exist_ok=True)
    key=directory/'release.p12'
    print('Owner keystore:',key)
    mode=input('Choose create, verify or configure: ').lower().strip()
    if mode not in ['create','verify','configure']: return
    password=getpass.getpass('Keystore password (use a password manager): ')
    if mode=='create':
        if len(password)<20 or not password.isascii() or password.strip()!=password: raise SystemExit('Use 20+ ASCII characters without outer spaces.')
        if getpass.getpass('Confirm password: ')!=password: raise SystemExit('Passwords differ.')
    digest=keytool(key,password,mode=='create')
    print('Certificate SHA-256:',digest)
    if mode!='configure':
        print('Back up release.p12 on encrypted offline storage. Save the password separately.')
        return
    backup=Path(input('Path to the offline backup file for comparison: ').strip().strip('"'))
    if backup.samefile(key) or backup.read_bytes()!=key.read_bytes(): raise SystemExit('Backup verification failed.')
    repo=input('Target GitHub owner/repository: ').strip()
    if not re.fullmatch('VictorGeiger/GuildSwarmAI',repo): raise SystemExit('Unexpected repository.')
    if run(['gh','api','user','--jq','.login']).decode().strip().lower()!='victorgeiger': raise SystemExit('Wrong GitHub account.')
    path='repos/'+repo+'/environments/android-release'
    cfg=json.loads(run(['gh','api',path]))
    rules=cfg.get('protection_rules',[])
    reviewers=[r['reviewer'].get('login','').lower() for rule in rules if rule['type']=='required_reviewers' for r in rule.get('reviewers',[])]
    if reviewers!=['victorgeiger'] or not (cfg.get('deployment_branch_policy') or {}).get('custom_branch_policies'):
        raise SystemExit('Require the owner as sole reviewer and restrict deployments to main.')
    branches=json.loads(run(['gh','api',path+'/deployment-branch-policies']))
    if branches['total_count']!=1 or branches['branch_policies'][0]['name']!='main' or branches['branch_policies'][0].get('type','branch')!='branch':
        raise SystemExit('Require main branch only.')
    if input('Type '+repo+' to store signing credentials as protected environment secrets: ')!=repo: return
    for name,value in [('RELEASE_KEY_B64',base64.b64encode(key.read_bytes())),('RELEASE_PASSWORD',password.encode()),('RELEASE_CERT_SHA256',digest.encode())]:
        run(['gh','secret','set',name,'--env','android-release','--repo',repo],input=value)
    print('Configured. Keep both backups and the password safe.')
if __name__=='__main__': main()
