import gi
import subprocess
import sys
import time
import warnings
from pathlib import Path

warnings.filterwarnings('ignore')
gi.require_version('Atspi', '2.0')
from gi.repository import Atspi

Atspi.init()
desktop = Atspi.get_desktop(0)
app = next(
    desktop.get_child_at_index(i)
    for i in range(desktop.get_child_count())
    if 'mdwriter' in (desktop.get_child_at_index(i).get_name() or '').lower()
)


def walk(node):
    yield node
    for index in range(node.get_child_count()):
        try:
            yield from walk(node.get_child_at_index(index))
        except Exception:
            pass


def name(node):
    try:
        return node.get_name() or ''
    except Exception:
        return ''


def role(node):
    try:
        return node.get_role_name() or ''
    except Exception:
        return ''


def find(predicate):
    return next((node for node in walk(app) if predicate(node)), None)


def wait_for(predicate, timeout=10):
    deadline = time.time() + timeout
    while time.time() < deadline:
        found = find(predicate)
        if found:
            return found
        time.sleep(0.25)
    return None


def wtype(*args):
    subprocess.run(['wtype', *args], check=True)


def focus_editor():
    editor = wait_for(lambda node: role(node) == 'entry' and name(node) == 'Markdown editor')
    if not editor:
        raise RuntimeError('Markdown editor not found')
    editor.get_component_iface().grab_focus()
    time.sleep(0.3)


def click_button(label):
    button = wait_for(lambda node: role(node) == 'button' and name(node) == label)
    if not button:
        raise RuntimeError(f'Button not found: {label}')
    button.get_action_iface().do_action(0)
    time.sleep(0.5)


def open_file(path):
    button = wait_for(lambda node: role(node) == 'button' and name(node) == 'Open')
    button.get_action_iface().do_action(0)
    time.sleep(1)
    chooser = wait_for(lambda node: role(node) == 'file chooser' and 'Widget' in name(node))
    if not chooser:
        raise RuntimeError('File chooser not found')
    chooser.get_action_iface().do_action(0)
    time.sleep(0.6)

    def location_text():
        for node in walk(app):
            if role(node) != 'text':
                continue
            parent = node.get_parent()
            while parent:
                parent_name = name(parent).lower()
                if 'ubicaci' in parent_name or 'location' in parent_name:
                    return node
                parent = parent.get_parent()
        return None

    location = None
    deadline = time.time() + 10
    while time.time() < deadline:
        location = location_text()
        if location:
            break
        time.sleep(0.25)
    if not location:
        raise RuntimeError('Location field not found')
    location.get_component_iface().grab_focus()
    location.get_editable_text_iface().set_text_contents(path)
    time.sleep(0.4)
    Atspi.generate_keyboard_event(65293, '', Atspi.KeySynthType.PRESSRELEASE)
    location.get_action_iface().do_action(0)
    time.sleep(1.5)


def save():
    focus_editor()
    wtype('-M', 'ctrl', '-k', 's', '-m', 'ctrl')
    time.sleep(1.2)


mode = sys.argv[1]
path = Path(sys.argv[2])


def editor():
    node = wait_for(lambda n: role(n) == 'entry' and name(n) == 'Markdown editor')
    if not node:
        raise RuntimeError('Markdown editor not found')
    return node


def editor_text():
    text = editor().get_text()
    return Atspi.Text.get_text(text, 0, Atspi.Text.get_character_count(text))


def focused():
    result = []
    for node in walk(app):
        try:
            if node.get_state_set().contains(Atspi.StateType.FOCUSED):
                result.append((role(node), name(node)))
        except Exception:
            pass
    return result


def focus_named(role_name, accessible_name):
    node = wait_for(lambda n: role(n) == role_name and name(n) == accessible_name)
    if not node:
        raise RuntimeError(f'Not found: {role_name} {accessible_name}')
    node.get_component_iface().grab_focus()
    time.sleep(0.3)


open_file(str(path))
focus_editor()
wtype('-M', 'ctrl', '-k', 'f', '-m', 'ctrl')
time.sleep(0.5)
focus_named('entry', 'Find')
wtype('alpha')
time.sleep(0.3)
assert editor_text().rstrip('\n') == 'alpha beta alpha', editor_text()
print('Find focus:', focused())

if mode == 'shortcut':
    wtype('-M', 'ctrl', '-k', 'b', '-m', 'ctrl')
    time.sleep(0.4)
    actual = editor_text().rstrip('\n')
    print('after Ctrl+B:', repr(actual))
    assert actual == 'alpha beta alpha', actual
    print('PASS shortcut')
elif mode == 'history':
    focus_named('entry', 'Replace')
    wtype('omega')
    time.sleep(0.3)
    click_button('replace all')
    actual = editor_text().rstrip('\n')
    print('after Replace All:', repr(actual))
    assert actual == 'omega beta omega', actual
    print('button focus:', focused())
    assert any(r == 'button' and n == 'replace all' for r, n in focused()), focused()
    wtype('-M', 'ctrl', '-k', 'z', '-m', 'ctrl')
    time.sleep(0.5)
    actual = editor_text().rstrip('\n')
    print('after Ctrl+Z:', repr(actual))
    assert actual == 'alpha beta alpha', actual
    assert any(r == 'button' and n == 'replace all' for r, n in focused()), focused()
    wtype('-M', 'ctrl', '-M', 'shift', '-k', 'z', '-m', 'shift', '-m', 'ctrl')
    time.sleep(0.5)
    actual = editor_text().rstrip('\n')
    print('after Ctrl+Shift+Z:', repr(actual))
    assert actual == 'omega beta omega', actual
    assert any(r == 'button' and n == 'replace all' for r, n in focused()), focused()
    wtype('-M', 'ctrl', '-k', 'z', '-m', 'ctrl')
    time.sleep(0.3)
    wtype('-M', 'ctrl', '-k', 'y', '-m', 'ctrl')
    time.sleep(0.5)
    actual = editor_text().rstrip('\n')
    print('after Ctrl+Y:', repr(actual))
    assert actual == 'omega beta omega', actual
    print('PASS history')
else:
    raise ValueError(mode)
