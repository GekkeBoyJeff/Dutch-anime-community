CREATE TRIGGER link_member_to_auth_user
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.link_member_to_auth_user();