export function getUserId() {
  let id = localStorage.getItem('device_user_id');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('device_user_id', id); }
  return id;
}
