import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import {
    collectionGroup,
    getDoc,
    onSnapshot,
    query, where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    RefreshControl,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { auth, db } from '../auth/firebaseConfig';

export default function FavoritesPage() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [recipes, setRecipes] = useState([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setChecking(false);
      if (!currentUser) {
        router.replace('/connexion');
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) {
      setRecipes([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const favoritesQuery = query(
      collectionGroup(db, 'favorites'),
      where('userId', '==', user.uid)
    );

    const unsub = onSnapshot(favoritesQuery, async (snapshot) => {
      try {
        const docs = await Promise.all(
          snapshot.docs.map(async (favoriteDoc) => {
            const recipeRef = favoriteDoc.ref.parent.parent;
            if (!recipeRef) return null;

            const recipeSnap = await getDoc(recipeRef);
            if (!recipeSnap.exists()) return null;

            return { id: recipeSnap.id, ...recipeSnap.data() };
          })
        );

        const nextRecipes = docs
          .filter(Boolean)
          .sort((left, right) => {
            const leftTime = left.createdAt?.toDate ? left.createdAt.toDate().getTime() : 0;
            const rightTime = right.createdAt?.toDate ? right.createdAt.toDate().getTime() : 0;
            return rightTime - leftTime;
          });

        setRecipes(nextRecipes);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    }, () => {
      setLoading(false);
      setRefreshing(false);
    });

    return unsub;
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
  };

  const formatDate = (ts) => {
    if (!ts) return '';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  const renderRecipe = ({ item }) => (
    <Link href={`/post/${item.id}`} asChild>
      <Pressable style={styles.card}>
        {item.photoURL ? (
          <Image source={{ uri: item.photoURL }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.cardImagePlaceholder]}>
            <Ionicons name="restaurant-outline" size={42} color="#F97316" />
          </View>
        )}

        <View style={styles.cardContent}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.favoritePill}>
              <Ionicons name="heart" size={14} color="#FFF" />
              <Text style={styles.favoritePillText}>Favori</Text>
            </View>
            <Text style={styles.postDate}>{formatDate(item.createdAt)}</Text>
          </View>

          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.authorName}>
            Par {item.authorName || 'Auteur inconnu'}
          </Text>

          {item.ingredients?.length > 0 && (
            <Text style={styles.ingredientsPreview} numberOfLines={2}>
              {item.ingredients.join(' · ')}
            </Text>
          )}

          <View style={styles.cardFooter}>
            <View style={styles.stats}>
              <View style={styles.stat}>
                <Ionicons name="heart-outline" size={15} color="#F43F5E" />
                <Text style={styles.statText}>{item.favoriteCount || 0}</Text>
              </View>
              <View style={styles.stat}>
                <Ionicons name="chatbubble-outline" size={15} color="#64748B" />
                <Text style={styles.statText}>{item.commentCount || 0}</Text>
              </View>
            </View>
            <Text style={styles.seeMore}>Voir →</Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );

  if (checking) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#F97316" style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerEmoji}>📖</Text>
          <View>
            <Text style={styles.headerTitle}>Mon carnet</Text>
            <Text style={styles.headerSub}>Toutes mes recettes favorites</Text>
          </View>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#F97316" style={styles.loader} />
      ) : recipes.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>💔</Text>
          <Text style={styles.emptyTitle}>Aucun favori pour l&apos;instant</Text>
          <Text style={styles.emptyText}>
            Ajoutez des recettes a votre carnet depuis leur fiche detaillee.
          </Text>
          <Link href="/blog" asChild>
            <Pressable style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Decouvrir des recettes</Text>
            </Pressable>
          </Link>
        </View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={(item) => item.id}
          renderItem={renderRecipe}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F97316" />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8F5' },
  header: {
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE8D8',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerEmoji: { fontSize: 34 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#1C1917' },
  headerSub: { fontSize: 12, color: '#A8763E', fontWeight: '500' },
  loader: { flex: 1 },
  list: { padding: 16, gap: 14, paddingBottom: 90 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FDE8D8',
  },
  cardImage: { width: '100%', height: 170 },
  cardImagePlaceholder: {
    backgroundColor: '#FEF3E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: { padding: 14, gap: 8 },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  favoritePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F43F5E',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  favoritePillText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  postDate: { fontSize: 12, color: '#A8A29E', fontWeight: '600' },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#1C1917' },
  authorName: { fontSize: 13, color: '#78716C', fontWeight: '600' },
  ingredientsPreview: { fontSize: 13, lineHeight: 20, color: '#57534E' },
  cardFooter: {
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  seeMore: { fontSize: 13, fontWeight: '700', color: '#F97316' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyEmoji: { fontSize: 46, marginBottom: 12 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: '#1C1917', marginBottom: 8 },
  emptyText: { fontSize: 14, lineHeight: 22, color: '#78716C', textAlign: 'center', marginBottom: 18 },
  emptyBtn: {
    backgroundColor: '#F97316',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
  },
  emptyBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});