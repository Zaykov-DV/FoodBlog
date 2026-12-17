import { defineStore } from 'pinia'

export const useAuthUserStore = defineStore('AuthStore', {
    state: () => {
        return {
            user: null,
            profileFirstName: null,
            profileLastName: null,
            profileUserName: null,
            profileEmail: null,
            profileId: null,
            profileInitials: null,
            isAdmin: null
        }
    },
    actions: {
        async getCurrentUser() {
            const { $db, $firebase } = useNuxtApp()
            const user = $firebase.auth().currentUser
            if (!user) return

            const dataBase = $db.collection('users').doc(user.uid)
            const dbResults = await dataBase.get();
            this.setProfileInfo(dbResults);
            this.setProfileInitials()
        },

        setProfileInfo(doc) {
            this.profileId = doc.id;
            this.profileEmail = doc.data().email;
            this.profileFirstName = doc.data().firstName;
            this.profileLastName = doc.data().lastName;
            this.profileUserName = doc.data().userName;
            this.isAdmin = doc.data().isAdmin;
        },
        setProfileInitials() {
            this.profileInitials = this.profileFirstName.match(/(\b\S)?/g).join("")
                + this.profileLastName.match(/(\b\S)?/g).join("");
        },
        updateUser(payload) {
            this.user = payload
        },
        async updateUserSettings() {
            const { $db } = useNuxtApp()
            const dataBase = $db.collection('users').doc(this.profileId);
            await dataBase.update({
                firstName: this.profileFirstName,
                lastName: this.profileLastName,
                userName: this.profileUserName,
            });
            this.setProfileInitials()
        },
        changeFirstName(payload) {
            this.profileFirstName = payload
        },
        changeLastName(payload) {
            this.profileLastName = payload
        },
        changeUserName(payload) {
            this.profileUserName = payload
        }
    }
})