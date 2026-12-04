# -*- coding: utf-8 -*-
"""
화성(SemPlus) 카드매출 수집 — 사장님 PC 에서 돌리는 실행기.

왜 PC 에서 돌리나:
  KIS정보통신 해킹 사고(2026-11-18) 뒤 보안이 강화되어 semplus.kisvan.co.kr 가
  해외·데이터센터 IP 를 막았다. 그래서 GitHub 서버에서는 접속 자체가 끊긴다
  (net::ERR_CONNECTION_RESET). 한국에 있는 이 PC 에서는 정상 접속된다.

하는 일:
  1) 같은 폴더의 `설정.txt` 를 읽어 아이디·비밀번호·Firebase 열쇠 파일 위치를 알아낸다.
  2) 그 값을 환경변수로 넣고 scrape_semplus.py (또는 backfill_semplus.py) 를 돌린다.
  3) 화면에 보여 주면서 logs\\카드매출_YYYY-MM-DD.txt 에도 같이 적는다.

※ 아이디·비밀번호·열쇠 내용은 **화면이나 기록에 절대 찍지 않는다.**
"""
import io
import os
import subprocess
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
CONF = os.path.join(HERE, '설정.txt')
LOGDIR = os.path.join(HERE, 'logs')
NEEDED = ['SEMPLUS_ID', 'SEMPLUS_PW', 'FIREBASE_KEY_FILE']


def die(msg):
    print('')
    print('!! ' + msg)
    print('')
    sys.exit(2)


def read_conf():
    if not os.path.exists(CONF):
        die('설정.txt 가 없습니다.\n'
            '   같은 폴더의 「설정_예시.txt」 를 복사해 「설정.txt」 로 이름을 바꾸고,\n'
            '   그 안에 아이디·비밀번호·열쇠 파일 위치를 적어 주세요.')
    conf = {}
    with io.open(CONF, encoding='utf-8-sig') as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith('#'):
                continue
            if '=' not in line:
                continue
            k, v = line.split('=', 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if v:
                conf[k] = v
    missing = [k for k in NEEDED if not conf.get(k)]
    if missing:
        die('설정.txt 에 아직 비어 있는 칸이 있습니다: ' + ', '.join(missing))
    return conf


def build_env(conf):
    env = os.environ.copy()
    env['SEMPLUS_ID'] = conf['SEMPLUS_ID']
    env['SEMPLUS_PW'] = conf['SEMPLUS_PW']
    keyfile = conf['FIREBASE_KEY_FILE']
    if not os.path.isabs(keyfile):
        keyfile = os.path.join(HERE, keyfile)
    if not os.path.exists(keyfile):
        die('Firebase 열쇠 파일을 찾지 못했습니다:\n   ' + keyfile +
            '\n   설정.txt 의 FIREBASE_KEY_FILE 을 실제 파일 위치로 고쳐 주세요.')
    with io.open(keyfile, encoding='utf-8-sig') as f:
        env['FIREBASE_SERVICE_ACCOUNT_JSON'] = f.read()
    env['PYTHONIOENCODING'] = 'utf-8'
    env['PYTHONUTF8'] = '1'
    return env


def main():
    args = sys.argv[1:]
    mode = 'backfill' if (args and args[0] == '--backfill') else 'daily'
    rest = args[1:] if mode == 'backfill' else args
    script = 'backfill_semplus.py' if mode == 'backfill' else 'scrape_semplus.py'

    # 쓸 수 있는 파이썬인지 먼저 본다 (3.13 이상이면 playwright 설치가 애초에 안 된다)
    try:
        sys.path.insert(0, HERE)
        import importlib
        _chk = importlib.import_module('_pycheck')
        if not _chk.check(quiet=True):
            _chk.check(quiet=False)      # 왜 안 되는지 사람이 읽게 찍어 준다
            sys.exit(2)
    except SystemExit:
        raise
    except Exception:
        pass        # 확인 파일이 없어도 그냥 진행한다

    conf = read_conf()
    env = build_env(conf)

    if not os.path.isdir(LOGDIR):
        os.makedirs(LOGDIR)
    stamp = datetime.now()
    logpath = os.path.join(LOGDIR, '카드매출_' + stamp.strftime('%Y-%m-%d') + '.txt')
    head = ('=' * 60) + '\n' + stamp.strftime('%Y-%m-%d %H:%M:%S') + \
           ('  화성 카드매출 ' + ('빈기간 채우기' if mode == 'backfill' else '매일 수집') + ' 시작') + '\n'
    print(head, end='')

    cmd = [sys.executable, os.path.join(HERE, script)] + rest
    proc = subprocess.Popen(cmd, cwd=HERE, env=env, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, bufsize=1,
                            universal_newlines=True, encoding='utf-8', errors='replace')
    lines = []
    for line in proc.stdout:
        line = line.rstrip('\n')
        print(line)
        lines.append(line)
    code = proc.wait()

    tail = ('\n' + datetime.now().strftime('%Y-%m-%d %H:%M:%S') + '  ' +
            ('끝 — 정상' if code == 0 else ('끝 — 실패 (코드 %d)' % code)) + '\n')
    print(tail, end='')
    try:
        with io.open(logpath, 'a', encoding='utf-8') as f:
            f.write(head)
            f.write('\n'.join(lines) + '\n')
            f.write(tail)
    except Exception as e:
        print('(기록 파일을 쓰지 못했습니다: %s)' % e)

    # 오래된 기록은 90일만 남긴다
    try:
        import time
        cut = time.time() - 90 * 86400
        for fn in os.listdir(LOGDIR):
            fp = os.path.join(LOGDIR, fn)
            if os.path.isfile(fp) and os.path.getmtime(fp) < cut:
                os.remove(fp)
    except Exception:
        pass

    sys.exit(code)


if __name__ == '__main__':
    main()
