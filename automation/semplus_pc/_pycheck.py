# -*- coding: utf-8 -*-
"""
이 수집기가 돌아갈 수 있는 파이썬인지 확인한다. (3.9 ~ 3.12 만 받는다)

까닭: playwright 1.47.0 이 greenlet 3.0.3 을 콕 집어 요구하는데, 그 꾸러미의
      Windows 용 '미리 만든 파일(wheel)' 은 3.12 까지만 있다. 3.13 이상에서는
      pip 이 C 소스를 직접 컴파일하려 들어 (컴파일러가 없으므로) 설치가 실패한다.

  python _pycheck.py           → 사람이 읽을 안내를 찍고 0/1 로 끝난다
  python _pycheck.py --quiet   → 아무것도 안 찍고 0/1 로만 끝난다 (배치가 고를 때 씀)
"""
import sys

OK_MIN = (3, 9)
OK_MAX = (3, 12)


def check(quiet=False):
    v = sys.version_info
    cur = '%d.%d.%d' % (v.major, v.minor, v.micro)
    if OK_MIN <= (v.major, v.minor) <= OK_MAX:
        if not quiet:
            print('파이썬 %s - 쓸 수 있습니다.' % cur)
        return True
    if quiet:
        return False
    print('')
    print('!! 지금 파이썬은 %s 입니다. 이 수집기는 3.9 ~ 3.12 에서 돌아갑니다.' % cur)
    print('')
    print('   https://www.python.org/downloads/windows/ 에서')
    print('   Python 3.12.10 의 "Windows installer (64-bit)" 를 받아 설치해 주세요.')
    print('   (파일 이름 python-3.12.10-amd64.exe · "Add python.exe to PATH" 체크)')
    print('')
    print('   까닭: playwright 1.47.0 이 요구하는 greenlet 3.0.3 의 Windows 용')
    print('         미리 만든 파일이 3.12 까지만 있습니다. 3.13 이상에서는')
    print('         C 컴파일러가 없어 설치가 실패합니다.')
    print('')
    return False


if __name__ == '__main__':
    sys.exit(0 if check('--quiet' in sys.argv) else 1)
