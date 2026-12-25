export default {
  passwordRule: {
    length: '8-20 characters long',
    upper: 'At least 1 uppercase letter',
    lower: 'At least 1 lowercase letter',
    digit: 'At least 1 number',
    special: 'At least 1 special character',
    unique: 'At least 4 different characters',
    repeat: 'No character repeated more than 2 times in a row',
    sequence: 'No sequential numbers',
    allowedChars: 'Only these special characters are allowed: {chars} (no spaces)',
    match: 'Passwords match',
    passed: 'Passed',
    failed: 'Not passed yet'
  },
  changePassword: {
    title: 'Change password',
    forcedTitle: 'Set a new password',
    forcedHint: 'An administrator reset the password of this account. Please set your own password before continuing.',
    currentPassword: 'Current password',
    temporaryPassword: 'Current password (temporary password)',
    newPassword: 'New password',
    confirmPassword: 'Confirm new password',
    submit: 'Save new password',
    back: 'Back',
    success: 'Password changed',
    currentRequired: 'Please enter your current password',
    currentWrong: 'The current password is incorrect',
    temporaryWrong: 'The current password (temporary password) is incorrect',
    newRequired: 'Please enter a new password',
    newInvalid: 'The new password does not meet the rules yet',
    confirmRequired: 'Please confirm the new password',
    confirmMismatch: 'Passwords do not match'
  },
  resetPassword: {
    button: 'Reset password',
    confirmTitle: 'Reset the password of {username}',
    confirmMessage: 'The old password stops working immediately, signed-in devices must sign in again, and the AI connections of this account are disconnected.',
    resultTitle: 'Password reset',
    temporaryOf: 'Temporary password of',
    copy: 'Copy password',
    copyFailed: 'Automatic copy failed. The password is selected, please copy it yourself.',
    note: 'Send it to the account owner in a private chat only. They will set a new password at first sign-in. It cannot be shown again after closing.',
    done: 'Sent, close window'
  }
}
