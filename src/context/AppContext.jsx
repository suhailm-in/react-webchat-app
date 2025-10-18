import { doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import { createContext, useEffect, useState } from "react";
import { auth, db } from "../config/firebase";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

export const AppContext = createContext()

const AppContextProvider = (props) => {

    const [userData, setUserData] = useState(null);
    const [chatData, setChatData] = useState(null);
    const [messagesId, setMessagesId] = useState(null);
    const [messages, setMessages] = useState([])
    const [chatUser, setChatUser] = useState(null);
    const [chatVisible,setChatVisible] = useState(false);
    const navigate = useNavigate();

    const loadUserData = async (uid) => {
        try {
            const userRef = doc(db, 'users', uid);
            const userSnap = await getDoc(userRef);
            const userData = userSnap.data();

            setUserData(userData);

            // Save to localStorage for persistence
            localStorage.setItem('userData', JSON.stringify(userData));

            // Only redirect if name is missing
            if (!userData.name) {
            navigate('/profile');
            }

            // Update lastSeen
            await updateDoc(userRef, {
                lastSeen: Date.now()
            })

            setInterval(async () => {
                await updateDoc(userRef, { lastSeen: Date.now() });
            }, 60000);

            return () => clearInterval(interval);

        } catch (error) {
            toast.error(error.message)
        }
    }

    // Load from localStorage on app start
    useEffect(() => {
        const storedUser = localStorage.getItem("userData");
        if (storedUser) setUserData(JSON.parse(storedUser));
    }, []);

    // Fetch chat data in real-time
    useEffect(() => {
        if (userData) {
            const chatRef = doc(db, 'chats', userData.id)
            const unSub = onSnapshot(chatRef, async (res) => {
                const chatItems = res.data().chatsData;
                const tempData = [];
                for (const item of chatItems) {
                    const userRef = doc(db, "users", item.rId);
                    const userSnap = await getDoc(userRef);
                    const userData = userSnap.data();
                    tempData.push({ ...item, userData });
                }
                setChatData(tempData.sort((a, b) => b.updatedAt - a.updatedAt));
            })

            return () => {
                unSub();
            }
        }
    }, [userData])


    // Refresh chat data every 10 seconds
    useEffect(() => {
        if (userData) {
            setInterval(async () => {
                const chatRef = doc(db, 'chats', userData.id)
                const data = await getDoc(chatRef)
                const chatItems = data.data().chatsData;
                const tempData = [];
                for (const item of chatItems) {
                    const userRef = doc(db, "users", item.rId);
                    const userSnap = await getDoc(userRef);
                    const userData = userSnap.data();
                    tempData.push({ ...item, userData });
                }
                setChatData(tempData.sort((a, b) => b.updatedAt - a.updatedAt));
            }, 10000);
        }
    }, [userData])

    // Logout
    const logout = async () => {
        await firebaseLogout();
        localStorage.removeItem("userData");
        window.location.reload();
    };

    const value = {
        userData,setUserData,
        loadUserData,
        chatData,
        messagesId,
        setMessagesId,
        chatUser, setChatUser,
        chatVisible,setChatVisible,
        messages,setMessages
    }

    return (
        <AppContext.Provider value={value}>
            {props.children}
        </AppContext.Provider>
    )

}

export default AppContextProvider;