export enum DomainCommand {
  User_Register = 'command.user.register',
  User_Login = 'command.user.login',
  User_UpdateProfile = 'command.user.update_profile',
}

export enum DomainEvent {
  User_Registered = 'event.user.registered',
  User_ProfileUpdated = 'event.user.profile_updated',
  User_LoggedIn = 'event.user.logged_in',
}

export enum DomainQuery {
  User_Profile = 'query.user.profile',
}
