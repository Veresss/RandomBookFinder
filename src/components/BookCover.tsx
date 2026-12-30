import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getSpineColor } from '../data/filters';
import type { Book } from '../types/book';

interface BookCoverProps {
  book: Book;
  width: number;
  height: number;
  serifFont?: string;
}

export function BookCover({ book, width, height, serifFont }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const spineColor = getSpineColor(book.id);

  useEffect(() => {
    setFailed(false);
  }, [book.id, book.coverUrl]);

  const showImage = Boolean(book.coverUrl) && !failed;
  const spineWidth = width >= 130 ? 10 : 6;

  return (
    <View
      style={[
        styles.frame,
        {
          width,
          height,
          backgroundColor: spineColor,
        },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: book.coverUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityLabel={`Cover of ${book.title}`}
        />
      ) : (
        <View style={styles.clothFallback}>
          <View style={styles.clothRule}>
            <Text
              numberOfLines={width >= 130 ? 4 : 3}
              style={[
                styles.clothTitle,
                {
                  fontFamily: serifFont,
                  fontSize: width >= 130 ? 15 : 11,
                  lineHeight: width >= 130 ? 19 : 14,
                },
              ]}
            >
              {book.title || 'Untitled'}
            </Text>
            {book.authors[0] ? (
              <Text
                numberOfLines={1}
                style={[styles.clothAuthor, { fontSize: width >= 130 ? 11 : 9 }]}
              >
                {book.authors[0]}
              </Text>
            ) : null}
          </View>
        </View>
      )}
      {/* Tactile cloth spine & hinge crease */}
      <View
        pointerEvents="none"
        style={[
          styles.spineStrip,
          {
            width: spineWidth,
            backgroundColor: spineColor,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[styles.hingeCrease, { left: spineWidth }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
    flexShrink: 0,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  clothFallback: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 10,
    justifyContent: 'space-between',
  },
  clothRule: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(246, 244, 238, 0.34)',
    borderRadius: 2,
    padding: 8,
    justifyContent: 'space-between',
  },
  clothTitle: {
    color: '#F6F4EE',
    fontWeight: '600',
  },
  clothAuthor: {
    color: 'rgba(246, 244, 238, 0.78)',
  },
  spineStrip: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    opacity: 0.92,
  },
  hingeCrease: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
});
