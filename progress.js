const prefix = 'scratch-lessons:v1:';
const temporary = new Map();
let storageUnavailable = false;

function read(key) {
  if (temporary.has(key)) return temporary.get(key);
  try {
    return window.localStorage.getItem(key);
  } catch {
    storageUnavailable = true;
    return null;
  }
}

function write(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    temporary.delete(key);
  } catch {
    storageUnavailable = true;
    temporary.set(key, value);
  }
}

export function savesProgress() {
  return !storageUnavailable;
}

export function watchProgress(refresh) {
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) refresh();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) refresh();
  });
}

export function projectProgress(id, required, tests) {
  const project = prefix + 'project:' + id + ':';
  const visited = project + 'visited';
  const completed = project + 'completed';
  const checkKey = (kind, item) => project + kind + ':' + item;
  const checked = (kind, item) => read(checkKey(kind, item)) === '1';
  const meetsRequirements = () =>
    required.every(item => checked('required', item)) && tests.every(item => checked('test', item));

  return {
    checked,
    visit() {
      if (!read(visited)) write(visited, '1');
    },
    setChecked(kind, item, value) {
      write(checkKey(kind, item), value ? '1' : null);
      if (!value && kind !== 'bonus') write(completed, null);
    },
    finish() {
      if (meetsRequirements()) write(completed, '1');
    },
    status() {
      if (read(completed) === '1' && meetsRequirements()) return 'complete';
      return read(visited) === '1' ? 'continue' : 'start';
    },
  };
}
