# -*- coding: utf-8 -*-
"""
화성 카드매출 수집기 - 처음 설치.

배치 파일로 파이썬을 고르고 분기하다 창이 그냥 닫히는 일이 있어서,
고르기·설치·확인을 전부 파이썬이 한다. 화면에 보여 주면서
같은 폴더 설치기록.txt 에도 남긴다.
"""
import io
import os
import subprocess
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, '설치기록.txt')
OK_MIN, OK_MAX = (3, 9), (3, 12)
_lines = []


def say(msg=''):
    print(msg)
    _lines.append(msg)
    try:
        with io.open(LOG, 'w', encoding='utf-8') as f:
            f.write('\n'.join(_lines) + '\n')
    except Exception:
        pass


def good(exe):
    """그 python.exe 가 3.9~3.12 인가"""
    try:
        out = subprocess.run([exe, '-c', 'import sys;print("%d.%d"%sys.version_info[:2])'],
                             capture_output=True, text=True, timeout=30)
        v = (out.stdout or '').strip()
        a, _, b = v.partition('.')
        t = (int(a), int(b))
        return OK_MIN <= t <= OK_MAX, v
    except Exception:
        return False, ''


def candidates():
    la = os.environ.get('LOCALAPPDATA', '')
    pf = os.environ.get('ProgramFiles', '')
    out = []
    for mm in ('312', '311', '310', '39'):
        if la:
            out.append(os.path.join(la, 'Programs', 'Python', 'Python' + mm, 'python.exe'))
        if pf:
            out.append(os.path.join(pf, 'Python' + mm, 'python.exe'))
        out.append('C:\\Python' + mm + '\\python.exe')
    return out


def find_python():
    ok, v = good(sys.executable)
    if ok:
        return sys.executable, v
    for p in candidates():
        if os.path.exists(p):
            ok, v = good(p)
            if ok:
                return p, v
    for arg in ('-V:3.12', '-3.12', '-V:3.11', '-3.11', '-V:3.10', '-3.10'):
        try:
            out = subprocess.run(['py', arg, '-c', 'import sys;print(sys.executable)'],
                                 capture_output=True, text=True, timeout=30)
            p = (out.stdout or '').strip()
            if p and os.path.exists(p):
                ok, v = good(p)
                if ok:
                    return p, v
        except Exception:
            pass
    return None, ''


def run(exe, args, title):
    say('')
    say('  > ' + title)
    say('')
    p = subprocess.Popen([exe] + args, cwd=HERE, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, text=True, bufsize=1,
                         encoding='utf-8', errors='replace')
    for line in p.stdout:
        say('    ' + line.rstrip('\n'))
    return p.wait()


def main():
    say('=' * 60)
    say(' 화성 카드매출 수집 - 처음 설치   ' + datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
    say('=' * 60)
    say(' 폴더: ' + HERE)
    say(' 지금 이 스크립트를 돌린 파이썬: %s (%s)' % (sys.executable,
        '%d.%d.%d' % sys.version_info[:3]))

    exe, ver = find_python()
    if not exe:
        say('')
        say('!! 쓸 수 있는 파이썬(3.9~3.12)을 찾지 못했습니다.')
        say('   https://www.python.org/downloads/windows/ 에서')
        say('   Python 3.12.10 의 "Windows installer (64-bit)" 를 받아 설치해 주세요.')
        say('   (python-3.12.10-amd64.exe · "Add python.exe to PATH" 체크)')
        return 1
    say(' 쓸 파이썬: %s  (%s)' % (exe, ver))

    with io.open(os.path.join(HERE, '_pypath.txt'), 'w', encoding='utf-8') as f:
        f.write(exe)
    say(' 이 경로를 _pypath.txt 에 적어 뒀습니다 - 앞으로 늘 이것만 씁니다.')

    rc = run(exe, ['-m', 'pip', 'install', '--upgrade', 'pip'], '[1/3] pip 최신으로')
    rc = run(exe, ['-m', 'pip', 'install', '-r', 'requirements.txt'],
             '[2/3] 필요한 꾸러미 받기 (몇 분 걸립니다)')
    if rc != 0:
        say('')
        say('!! 꾸러미 설치가 실패했습니다 (코드 %d). 위 내용을 대화창에 올려 주세요.' % rc)
        return 1

    rc = run(exe, ['-m', 'playwright', 'install', 'chromium'],
             '[3/3] 브라우저(크로미움) 받기 (200MB, 몇 분 걸립니다)')
    if rc != 0:
        say('')
        say('!! 브라우저 받기가 실패했습니다 (코드 %d). 위 내용을 대화창에 올려 주세요.' % rc)
        return 1

    say('')
    say('  > 확인: 꾸러미가 제대로 들어갔나')
    chk = subprocess.run([exe, '-c',
                          'import openpyxl, playwright, firebase_admin; print("OK")'],
                         capture_output=True, text=True)
    say('    ' + ((chk.stdout or '') + (chk.stderr or '')).strip())
    if chk.returncode != 0:
        say('')
        say('!! 아직 빠진 꾸러미가 있습니다. 위 내용을 대화창에 올려 주세요.')
        return 1

    say('')
    say('=' * 60)
    say(' 설치 끝.')
    say('')
    say(' 다음: 설정.txt 와 firebase-key.json 을 확인한 뒤')
    say('       「2_시험실행.bat」 을 눌러 보세요.')
    say('=' * 60)
    return 0


if __name__ == '__main__':
    try:
        code = main()
    except Exception as e:
        say('')
        say('!! 뜻밖의 오류: %s: %s' % (type(e).__name__, e))
        code = 1
    sys.exit(code)
