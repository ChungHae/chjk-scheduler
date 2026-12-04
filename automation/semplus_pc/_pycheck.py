# -*- coding: utf-8 -*-
"""
이 수집기가 돌아갈 수 있는 파이썬인지 확인한다.

까닭: playwright 1.47.0 이 greenlet 3.0.3 을 콕 집어 요구하는데, 그 꾸러미의
      Windows 용 '미리 만든 파일(wheel)' 은 **3.12 까지만** 있다. 3.13 이상에서는
      pip 이 C 소스를 직접 컴파일하려 들어 (컴파일러가 없으므로) 설치가 실패한다.
      그래서 3.9 ~ 3.12 만 받아 준다. GitHub 서버 쪽도 3.12 로 돌고 있다.
"""
import sys

OK_MIN = (3, 9)
OK_MAX = (3, 12)   # 이 판까지 됨


def check(quiet=False):
    v = sys.version_info
    cur = '%d.%d.%d' % (v.major, v.minor, v.micro)
    if OK_MIN <= (v.major, v.minor) <= OK_MAX:
        if not quiet:
            print('파이썬 %s — 쓸 수 있습니다.' % cur)
        return True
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
    print('   3.12 를 이미 함께 깔아 두셨다면 이렇게 지정해 돌려도 됩니다:')
    print('       py -3.12 -m pip install -r requirements.txt')
    print('       py -3.12 -m playwright install chromium')
    print('       py -3.12 run_semplus.py')
    print('')
    return False


if __name__ == '__main__':
    sys.exit(0 if check() else 1)
